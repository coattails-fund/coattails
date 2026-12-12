// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

// Base Sepolia has no Coinbase stock tokens, Aerodrome pools, USDC or Chainlink NAV feeds.
// These four contracts stand in for them with the same interfaces the treasury calls.
// They are test assets: not the Coinbase tokens, not USDC, not Chainlink, worth nothing.

/// "Test USD (Sepolia)": 6 decimals like USDC. Anyone can mint a bounded amount.
contract TestUSD is ERC20("Test USD (Sepolia)", "tUSD") {
    uint256 public constant MAX_MINT = 10_000e6;

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        require(amount <= MAX_MINT, "over faucet cap");
        _mint(to, amount);
    }
}

/// Test share token: 8 decimals like the Coinbase B20 tokens, with the balanceOfUI the reconcile report reads.
contract TestStock is ERC20, Ownable {
    constructor(string memory name_, string memory symbol_, address owner_) ERC20(name_, symbol_) Ownable(owner_) {}

    function decimals() public pure override returns (uint8) {
        return 8;
    }

    function balanceOfUI(address a) external view returns (uint256) {
        return balanceOf(a);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}

/// Chainlink AggregatorV3 shape (8 decimals). The owner pushes a NAV; updatedAt is the push time.
contract TestNavFeed is Ownable {
    int256 public answer;
    uint256 public updatedAt;
    uint80 public round;
    string public description;

    constructor(string memory description_, int256 initial, address owner_) Ownable(owner_) {
        description = description_;
        _push(initial);
    }

    function decimals() external pure returns (uint8) {
        return 8;
    }

    function push(int256 value) external onlyOwner {
        _push(value);
    }

    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (round, answer, updatedAt, updatedAt, round);
    }

    function _push(int256 value) private {
        answer = value;
        updatedAt = block.timestamp;
        round++;
    }
}

interface IUniV3SwapCallback {
    function uniswapV3SwapCallback(int256 amount0Delta, int256 amount1Delta, bytes calldata data) external;
}

/// Fixed-price stand-in for an Aerodrome CL pool, exact-input USDC for stock only.
/// It enforces the caller's sqrtPriceLimit the way a real CL pool does (reverts "SPL" when the
/// pool price is already past the limit), takes its fee out of the output, and settles through the
/// swap callback, so the treasury's price guard is exercised for real.
contract TestPool is Ownable {
    address public immutable token0;
    address public immutable token1;
    IERC20 public immutable usdc;
    IERC20 public immutable stock;
    uint8 public immutable stockDecimals;
    uint256 public priceE8; // USD per whole stock token, 8 decimals, like the feed
    uint256 public feeBps;

    constructor(address usdc_, address stock_, uint256 priceE8_, uint256 feeBps_, address owner_) Ownable(owner_) {
        usdc = IERC20(usdc_);
        stock = IERC20(stock_);
        stockDecimals = ERC20(stock_).decimals();
        (token0, token1) = usdc_ < stock_ ? (usdc_, stock_) : (stock_, usdc_);
        priceE8 = priceE8_;
        feeBps = feeBps_;
    }

    function setPrice(uint256 priceE8_) external onlyOwner {
        priceE8 = priceE8_;
    }

    function sqrtPriceX96() public view returns (uint160) {
        uint256 stockScale = 10 ** (stockDecimals + 8);
        uint256 usdcScale = 1e6;
        return SafeCast.toUint160(
            token0 == address(usdc)
                ? Math.sqrt(Math.mulDiv(stockScale, 1 << 192, priceE8 * usdcScale, Math.Rounding.Ceil), Math.Rounding.Ceil)
                : Math.sqrt(Math.mulDiv(priceE8 * usdcScale, 1 << 192, stockScale))
        );
    }

    function swap(address recipient, bool zeroForOne, int256 amountSpecified, uint160 sqrtPriceLimitX96, bytes calldata data)
        external
        returns (int256 amount0, int256 amount1)
    {
        require(amountSpecified > 0 && zeroForOne == (token0 == address(usdc)), "USDC in only");
        uint160 current = sqrtPriceX96();
        require(zeroForOne ? sqrtPriceLimitX96 < current : sqrtPriceLimitX96 > current, "SPL");

        uint256 usdcIn = uint256(amountSpecified);
        uint256 out = Math.mulDiv(usdcIn * 10 ** stockDecimals, 1e8, priceE8 * 1e6) * (10_000 - feeBps) / 10_000;
        require(out > 0 && out <= stock.balanceOf(address(this)), "liquidity");
        require(stock.transfer(recipient, out), "transfer");
        (amount0, amount1) = zeroForOne
            ? (int256(usdcIn), -int256(out))
            : (-int256(out), int256(usdcIn));

        uint256 before = usdc.balanceOf(address(this));
        IUniV3SwapCallback(msg.sender).uniswapV3SwapCallback(amount0, amount1, data);
        require(usdc.balanceOf(address(this)) >= before + usdcIn, "IIA");
    }
}
