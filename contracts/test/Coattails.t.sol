// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Test, Vm} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Coattails} from "../src/Coattails.sol";

/// Fork tests on Base mainnet: real USDC, real B20 stock tokens, real Aerodrome pools, real NAV feeds.
/// Run: BASE_RPC_URL=https://mainnet.base.org forge test
contract CoattailsForkTest is Test {
    address constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;

    // symbol order: METAc, AMZNc, GOOGLc, NVDAc, TSLAc, AAPLc, MSFTc
    address[7] TOKENS = [
        0xb2000000000000000000008bC8786B856E61707C,
        0xb200000000000000000000d9192b6B456483C2E8,
        0xb2000000000000000000002D0BA3164cc74f58B7,
        0xb20000000000000000000078ee7ce2fE4908108C,
        0xb2000000000000000000001e800a7f5189430cD0,
        0xb200000000000000000000C2e324d24d7eEcd1fb,
        0xB200000000000000000000Ab99cFa739E253872B
    ];
    address[7] POOLS = [
        0xd072410fa13D242e1d53721Bcf7AF02e3455DC96,
        0x532e0F46d1e528507FC9454d5847C231f23bDDf6,
        0x16c70F04C3080a127486Cdf5a4C33c066bBF47C3,
        0xF668e21993f0ACd7ab00BB1cFbAeD0df28A3C8EC,
        0x7A33000372f3F028f074182CCb9d16cBEEfBF920,
        0xF5FCB9CDAFcE67d50AfEf298F88E709d2B946BA6,
        0x2740C0faAb738F6e346e545fDE02aEF9B1A01ee7
    ];
    address[7] FEEDS = [
        0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D,
        0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295,
        0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2,
        0x04689a41629776563E6822F76f2e57D148d28513,
        0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4,
        0x787f13dEa48Db0897CbCDD985de77809D837F988,
        0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c
    ];

    Coattails treasury;
    address owner = makeAddr("owner");
    address keeper = makeAddr("keeper");
    address fees = makeAddr("feeSource");
    Vm.Wallet attestor;
    address nvda;

    function setUp() public {
        vm.createSelectFork(vm.envOr("BASE_RPC_URL", string("https://mainnet.base.org")));
        attestor = vm.createWallet("attestor");
        treasury = new Coattails(USDC, owner, keeper, attestor.addr, 25e6, 60e6, 100);
        vm.startPrank(owner);
        for (uint256 i; i < TOKENS.length; i++) {
            treasury.setMarket(TOKENS[i], POOLS[i], FEEDS[i]);
        }
        vm.stopPrank();
        nvda = TOKENS[3];
        deal(USDC, fees, 500e6);
        vm.startPrank(fees);
        IERC20(USDC).approve(address(treasury), type(uint256).max);
        treasury.fund(100e6, "coin-fees");
        vm.stopPrank();
    }

    function _filing(uint16 row, address token) internal view returns (Coattails.Filing memory) {
        return Coattails.Filing(20035669, row, token, 25e6, uint40(block.timestamp + 1 days), sha256("filing.pdf"));
    }

    function _sign(Vm.Wallet memory w, Coattails.Filing memory f) internal returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(w, treasury.filingDigest(f));
        return abi.encodePacked(r, s, v);
    }

    function _buy(Coattails.Filing memory f, uint256 usdcIn) internal returns (uint256 spent, uint256 out) {
        bytes memory sig = _sign(attestor, f);
        vm.prank(keeper);
        return treasury.buy(f, sig, usdcIn);
    }

    function test_buysEveryMarketIntoTheTreasury() public {
        vm.prank(owner);
        treasury.setLimits(10e6, 100e6, 100);
        for (uint16 i; i < TOKENS.length; i++) {
            (uint256 spent, uint256 out) = _buy(_filing(i, TOKENS[i]), 5e6);
            assertEq(spent, 5e6);
            assertGt(out, 0);
            assertEq(IERC20(TOKENS[i]).balanceOf(address(treasury)), out);
        }
        assertEq(IERC20(USDC).balanceOf(address(treasury)), 100e6 - 5e6 * TOKENS.length);
    }

    function test_emitsTheFilingItBoughtFor() public {
        Coattails.Filing memory f = _filing(3, nvda);
        bytes memory sig = _sign(attestor, f);
        vm.recordLogs();
        vm.prank(keeper);
        treasury.buy(f, sig, 5e6);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        Vm.Log memory last = logs[logs.length - 1];
        assertEq(last.topics[0], Coattails.Bought.selector);
        assertEq(uint256(last.topics[1]), 20035669);
        assertEq(address(uint160(uint256(last.topics[2]))), nvda);
        assertTrue(treasury.executed(treasury.filingKey(20035669, 3)));

        Coattails.Purchase[] memory p = treasury.purchases();
        assertEq(p.length, 1);
        assertEq(p[0].docId, 20035669);
        assertEq(p[0].token, nvda);
        assertEq(p[0].tokensOut, IERC20(nvda).balanceOf(address(treasury)));
        assertEq(treasury.fundings()[0].source, bytes32("coin-fees"));
    }

    function test_oneBuyPerFilingLine() public {
        Coattails.Filing memory f = _filing(0, nvda);
        _buy(f, 5e6);
        bytes memory sig = _sign(attestor, f);
        vm.prank(keeper);
        vm.expectRevert(Coattails.AlreadyBought.selector);
        treasury.buy(f, sig, 5e6);
    }

    function test_rejectsSignatureFromAnyoneButTheAttestor() public {
        Coattails.Filing memory f = _filing(0, nvda);
        bytes memory sig = _sign(vm.createWallet("intruder"), f);
        vm.prank(keeper);
        vm.expectRevert(Coattails.BadSignature.selector);
        treasury.buy(f, sig, 5e6);
    }

    function test_rejectsAFilingEditedAfterSigning() public {
        Coattails.Filing memory f = _filing(0, nvda);
        bytes memory sig = _sign(attestor, f);
        f.token = TOKENS[0] == nvda ? TOKENS[1] : TOKENS[0];
        vm.prank(keeper);
        vm.expectRevert(Coattails.BadSignature.selector);
        treasury.buy(f, sig, 5e6);
    }

    function test_onlyKeeperOrOwnerExecutes() public {
        Coattails.Filing memory f = _filing(0, nvda);
        bytes memory sig = _sign(attestor, f);
        vm.expectRevert(Coattails.NotKeeper.selector);
        treasury.buy(f, sig, 5e6);
    }

    function test_expiredApprovalIsDead() public {
        Coattails.Filing memory f = _filing(0, nvda);
        bytes memory sig = _sign(attestor, f);
        vm.warp(f.deadline + 1);
        vm.prank(keeper);
        vm.expectRevert(Coattails.ApprovalExpired.selector);
        treasury.buy(f, sig, 5e6);
    }

    function test_perBuyCap() public {
        Coattails.Filing memory f = _filing(0, nvda);
        f.maxUsdc = 100e6;
        bytes memory sig = _sign(attestor, f);
        vm.prank(keeper);
        vm.expectRevert(Coattails.OverCap.selector);
        treasury.buy(f, sig, 25e6 + 1);
    }

    function test_perDayCap() public {
        _buy(_filing(0, nvda), 25e6);
        _buy(_filing(1, nvda), 25e6);
        Coattails.Filing memory f = _filing(2, nvda);
        bytes memory sig = _sign(attestor, f);
        vm.prank(keeper);
        vm.expectRevert(Coattails.OverDayCap.selector);
        treasury.buy(f, sig, 25e6);
    }

    function test_refusesToPayAboveNav() public {
        // Move the NAV 5% under the live pool price: the swap must not fill.
        address feed = FEEDS[3];
        (uint80 id, int256 nav,,,) = IFeedLike(feed).latestRoundData();
        vm.mockCall(
            feed,
            abi.encodeWithSelector(IFeedLike.latestRoundData.selector),
            abi.encode(id, nav * 95 / 100, block.timestamp, block.timestamp, id)
        );
        Coattails.Filing memory f = _filing(0, nvda);
        bytes memory sig = _sign(attestor, f);
        vm.prank(keeper);
        vm.expectRevert();
        treasury.buy(f, sig, 5e6);
        assertEq(IERC20(USDC).balanceOf(address(treasury)), 100e6);
    }

    function test_strangerCannotCallTheSwapCallback() public {
        vm.expectRevert(Coattails.BadCallback.selector);
        treasury.uniswapV3SwapCallback(1e6, 0, abi.encode(uint256(1e6)));
    }

    function test_withdrawalWaitsSevenDaysInPublic() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, keeper));
        vm.prank(keeper);
        treasury.queueWithdrawal(USDC, keeper, 1e6);

        vm.startPrank(owner);
        treasury.queueWithdrawal(USDC, owner, 40e6);
        vm.expectRevert(Coattails.NotReady.selector);
        treasury.executeWithdrawal();
        vm.warp(block.timestamp + 7 days);
        treasury.executeWithdrawal();
        vm.stopPrank();
        assertEq(IERC20(USDC).balanceOf(owner), 40e6);
        assertEq(treasury.withdrawn(USDC), 40e6);
    }
}

interface IFeedLike {
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}
