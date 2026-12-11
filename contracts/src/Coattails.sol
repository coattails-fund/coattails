// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

interface IFeed {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256 answer, uint256, uint256 updatedAt, uint80);
}

interface ICLPool {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function swap(address recipient, bool zeroForOne, int256 amountSpecified, uint160 sqrtPriceLimitX96, bytes calldata data)
        external
        returns (int256 amount0, int256 amount1);
}

/// Community stock treasury that buys what members of Congress disclose buying.
/// Money in: USDC from any fee source. Money out: only a swap into the stock token named by a
/// disclosure the attestor signed, once per disclosure line, inside per-buy and per-day caps, at a
/// price no worse than the Chainlink NAV plus `maxBasisBps`. Owner withdrawals wait seven days in public.
contract Coattails is Ownable2Step, ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_FEED_AGE = 4 days;
    uint256 public constant WITHDRAW_DELAY = 7 days;
    uint256 private constant BPS = 10_000;

    bytes32 public constant FILING_TYPEHASH = keccak256(
        "Filing(uint32 docId,uint16 row,address token,uint96 maxUsdc,uint40 deadline,bytes32 pdfSha256)"
    );

    /// One purchase line of a House Periodic Transaction Report, approved for mirroring.
    struct Filing {
        uint32 docId;
        uint16 row;
        address token;
        uint96 maxUsdc;
        uint40 deadline;
        bytes32 pdfSha256;
    }

    struct Market {
        address pool;
        address feed;
    }

    struct Withdrawal {
        address token;
        address to;
        uint256 amount;
        uint256 readyAt;
    }

    /// A purchase and the disclosure line behind it. Kept in storage so the report needs no indexer.
    struct Purchase {
        uint32 docId;
        uint16 row;
        address token;
        uint256 usdcSpent;
        uint256 tokensOut;
        uint256 navAnswer;
        bytes32 pdfSha256;
        uint256 blockNumber;
    }

    struct Funding {
        address from;
        uint256 amount;
        bytes32 source;
        uint256 blockNumber;
    }

    uint256 public constant MIN_FUNDING = 1e6;

    IERC20 public immutable USDC;
    Purchase[] private _purchases;
    Funding[] private _fundings;
    mapping(address token => uint256) public withdrawn;
    address public keeper;
    address public attestor;
    uint256 public maxPerBuy;
    uint256 public maxPerDay;
    uint16 public maxBasisBps;
    Withdrawal public pending;

    mapping(address token => Market) public markets;
    mapping(bytes32 filingKey => bool) public executed;
    mapping(uint256 day => uint256 usdc) public spentOn;

    address private transient swapPool;

    event Funded(address indexed from, uint256 amount, bytes32 indexed source);
    event Bought(
        uint32 indexed docId,
        uint16 row,
        address indexed token,
        uint256 usdcSpent,
        uint256 tokensOut,
        uint256 navAnswer,
        bytes32 pdfSha256
    );
    event MarketSet(address indexed token, address pool, address feed);
    event RolesSet(address keeper, address attestor);
    event LimitsSet(uint256 maxPerBuy, uint256 maxPerDay, uint16 maxBasisBps);
    event WithdrawalQueued(address indexed token, address indexed to, uint256 amount, uint256 readyAt);
    event WithdrawalCancelled();
    event Withdrawn(address indexed token, address indexed to, uint256 amount);

    error NotKeeper();
    error AlreadyBought();
    error ApprovalExpired();
    error BadSignature();
    error OverCap();
    error OverDayCap();
    error NoMarket();
    error BadMarket();
    error BadParams();
    error BadFeed();
    error BadCallback();
    error NoFill();
    error PriceAboveNav();
    error NotReady();
    error BelowMinimum();

    constructor(
        address usdc,
        address owner_,
        address keeper_,
        address attestor_,
        uint256 maxPerBuy_,
        uint256 maxPerDay_,
        uint16 maxBasisBps_
    ) Ownable(owner_) EIP712("Coattails", "1") {
        USDC = IERC20(usdc);
        _setRoles(keeper_, attestor_);
        _setLimits(maxPerBuy_, maxPerDay_, maxBasisBps_);
    }

    /// Any fee source pays the treasury here; `source` labels it in the reconcile report.
    function fund(uint256 amount, bytes32 source) external nonReentrant {
        if (amount < MIN_FUNDING) revert BelowMinimum();
        _fundings.push(Funding(msg.sender, amount, source, block.number));
        USDC.safeTransferFrom(msg.sender, address(this), amount);
        emit Funded(msg.sender, amount, source);
    }

    function purchases() external view returns (Purchase[] memory) {
        return _purchases;
    }

    function fundings() external view returns (Funding[] memory) {
        return _fundings;
    }

    function filingKey(uint32 docId, uint16 row) public pure returns (bytes32) {
        return keccak256(abi.encode(docId, row));
    }

    function filingDigest(Filing calldata f) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(FILING_TYPEHASH, f)));
    }

    function buy(Filing calldata f, bytes calldata signature, uint256 usdcIn)
        external
        nonReentrant
        returns (uint256 spent, uint256 tokensOut)
    {
        if (msg.sender != keeper && msg.sender != owner()) revert NotKeeper();
        bytes32 key = filingKey(f.docId, f.row);
        if (executed[key]) revert AlreadyBought();
        if (block.timestamp > f.deadline) revert ApprovalExpired();
        if (ECDSA.recover(filingDigest(f), signature) != attestor) revert BadSignature();
        if (usdcIn == 0 || usdcIn > f.maxUsdc || usdcIn > maxPerBuy) revert OverCap();
        uint256 today = block.timestamp / 1 days;
        if (spentOn[today] + usdcIn > maxPerDay) revert OverDayCap();
        Market memory m = markets[f.token];
        if (m.pool == address(0)) revert NoMarket();

        executed[key] = true;
        (uint256 nav, uint256 limitPerToken, uint8 feedDecimals) = _quote(m.feed);
        (spent, tokensOut) = _swap(m.pool, IERC20(f.token), usdcIn, limitPerToken, feedDecimals);
        spentOn[today] += spent;
        _purchases.push(Purchase(f.docId, f.row, f.token, spent, tokensOut, nav, f.pdfSha256, block.number));
        emit Bought(f.docId, f.row, f.token, spent, tokensOut, nav, f.pdfSha256);
    }

    function setMarket(address token, address pool, address feed) external onlyOwner {
        if (pool != address(0)) {
            address t0 = ICLPool(pool).token0();
            address t1 = ICLPool(pool).token1();
            bool paired = (t0 == address(USDC) && t1 == token) || (t1 == address(USDC) && t0 == token);
            if (!paired || feed == address(0)) revert BadMarket();
        }
        markets[token] = Market(pool, feed);
        emit MarketSet(token, pool, feed);
    }

    function setRoles(address keeper_, address attestor_) external onlyOwner {
        _setRoles(keeper_, attestor_);
    }

    function setLimits(uint256 maxPerBuy_, uint256 maxPerDay_, uint16 maxBasisBps_) external onlyOwner {
        _setLimits(maxPerBuy_, maxPerDay_, maxBasisBps_);
    }

    function queueWithdrawal(address token, address to, uint256 amount) external onlyOwner {
        uint256 readyAt = block.timestamp + WITHDRAW_DELAY;
        pending = Withdrawal(token, to, amount, readyAt);
        emit WithdrawalQueued(token, to, amount, readyAt);
    }

    function cancelWithdrawal() external onlyOwner {
        delete pending;
        emit WithdrawalCancelled();
    }

    function executeWithdrawal() external onlyOwner nonReentrant {
        Withdrawal memory w = pending;
        if (w.readyAt == 0 || block.timestamp < w.readyAt) revert NotReady();
        delete pending;
        withdrawn[w.token] += w.amount;
        IERC20(w.token).safeTransfer(w.to, w.amount);
        emit Withdrawn(w.token, w.to, w.amount);
    }

    function uniswapV3SwapCallback(int256 amount0Delta, int256 amount1Delta, bytes calldata data) external {
        if (msg.sender != swapPool) revert BadCallback();
        uint256 maxIn = abi.decode(data, (uint256));
        // The positive delta is what the pool is owed. It is always the USDC side of this swap.
        int256 owed = amount0Delta > 0 ? amount0Delta : amount1Delta;
        if (owed <= 0 || uint256(owed) > maxIn) revert BadCallback();
        USDC.safeTransfer(msg.sender, uint256(owed));
    }

    function _setRoles(address keeper_, address attestor_) private {
        if (attestor_ == address(0)) revert BadParams();
        keeper = keeper_;
        attestor = attestor_;
        emit RolesSet(keeper_, attestor_);
    }

    function _setLimits(uint256 maxPerBuy_, uint256 maxPerDay_, uint16 maxBasisBps_) private {
        if (maxBasisBps_ > 500) revert BadParams();
        maxPerBuy = maxPerBuy_;
        maxPerDay = maxPerDay_;
        maxBasisBps = maxBasisBps_;
        emit LimitsSet(maxPerBuy_, maxPerDay_, maxBasisBps_);
    }

    function _quote(address feed) private view returns (uint256 nav, uint256 limitPerToken, uint8 feedDecimals) {
        (, int256 answer,, uint256 updatedAt,) = IFeed(feed).latestRoundData();
        if (answer <= 0 || updatedAt > block.timestamp || block.timestamp - updatedAt > MAX_FEED_AGE) revert BadFeed();
        nav = uint256(answer);
        limitPerToken = nav * (BPS + maxBasisBps) / BPS;
        feedDecimals = IFeed(feed).decimals();
    }

    function _swap(address pool, IERC20 token, uint256 usdcIn, uint256 limitPerToken, uint8 feedDecimals)
        private
        returns (uint256 spent, uint256 tokensOut)
    {
        uint256 stockScale = 10 ** (IERC20Metadata(address(token)).decimals() + feedDecimals);
        uint256 usdcScale = 10 ** IERC20Metadata(address(USDC)).decimals();
        bool zeroForOne = ICLPool(pool).token0() == address(USDC);
        uint160 sqrtLimit = SafeCast.toUint160(
            zeroForOne
                ? Math.sqrt(Math.mulDiv(stockScale, 1 << 192, limitPerToken * usdcScale, Math.Rounding.Ceil), Math.Rounding.Ceil)
                : Math.sqrt(Math.mulDiv(limitPerToken * usdcScale, 1 << 192, stockScale))
        );

        uint256 usdcBefore = USDC.balanceOf(address(this));
        uint256 tokenBefore = token.balanceOf(address(this));
        swapPool = pool;
        ICLPool(pool).swap(address(this), zeroForOne, SafeCast.toInt256(usdcIn), sqrtLimit, abi.encode(usdcIn));
        swapPool = address(0);
        spent = usdcBefore - USDC.balanceOf(address(this));
        tokensOut = token.balanceOf(address(this)) - tokenBefore;

        if (spent == 0 || tokensOut == 0) revert NoFill();
        // Average fill including the pool fee must also sit under the NAV limit.
        if (spent * stockScale > limitPerToken * tokensOut * usdcScale) revert PriceAboveNav();
    }
}
