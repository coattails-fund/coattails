// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Script, console2} from "forge-std/Script.sol";
import {Coattails} from "../src/Coattails.sol";
import {TestUSD, TestStock, TestNavFeed, TestPool} from "../src/testnet/TestAssets.sol";

/// Base Sepolia deploy: test assets standing in for the Coinbase stock tokens, Aerodrome pools,
/// USDC and Chainlink NAV feeds, plus the treasury wired to them.
/// Run through scripts/sepolia-deploy.sh. Reads KEEPER_KEY (deployer, owner, keeper) and ATTESTOR_KEY.
contract DeploySepolia is Script {
    struct Listing {
        string name;
        string symbol;
        int256 navE8;
    }

    function run() external {
        uint256 deployerKey = vm.envUint("KEEPER_KEY");
        address deployer = vm.addr(deployerKey);
        address attestor = vm.addr(vm.envUint("ATTESTOR_KEY"));

        Listing[2] memory list = [
            Listing("Test NVDA share token (Sepolia)", "tNVDA", 126_19284762),
            Listing("Test AMZN share token (Sepolia)", "tAMZN", 250_66000000)
        ];

        vm.startBroadcast(deployerKey);
        TestUSD usd = new TestUSD();
        Coattails treasury = new Coattails(address(usd), deployer, deployer, attestor, 10e6, 100e6, 100);
        usd.mint(deployer, 1_000e6);
        console2.log("TestUSD", address(usd));
        console2.log("Coattails", address(treasury));
        for (uint256 i; i < list.length; i++) {
            TestStock stock = new TestStock(list[i].name, list[i].symbol, deployer);
            TestNavFeed feed = new TestNavFeed(string.concat(list[i].symbol, " / USD NAV (test)"), list[i].navE8, deployer);
            TestPool pool = new TestPool(address(usd), address(stock), uint256(list[i].navE8), 30, deployer);
            stock.mint(address(pool), 100_000e8);
            treasury.setMarket(address(stock), address(pool), address(feed));
            console2.log(list[i].symbol, address(stock));
            console2.log(string.concat(list[i].symbol, " feed"), address(feed));
            console2.log(string.concat(list[i].symbol, " pool"), address(pool));
        }
        vm.stopBroadcast();
    }
}
