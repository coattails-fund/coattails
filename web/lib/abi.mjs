import { parseAbi } from "viem";

export const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export const treasuryAbi = parseAbi([
  "struct Filing { uint32 docId; uint16 row; address token; uint96 maxUsdc; uint40 deadline; bytes32 pdfSha256; }",
  "struct Purchase { uint32 docId; uint16 row; address token; uint256 usdcSpent; uint256 tokensOut; uint256 navAnswer; bytes32 pdfSha256; uint256 blockNumber; }",
  "struct Funding { address from; uint256 amount; bytes32 source; uint256 blockNumber; }",
  "function buy(Filing f, bytes signature, uint256 usdcIn) returns (uint256, uint256)",
  "function fund(uint256 amount, bytes32 source)",
  "function setMarket(address token, address pool, address feed)",
  "function purchases() view returns (Purchase[])",
  "function fundings() view returns (Funding[])",
  "function withdrawn(address) view returns (uint256)",
  "function executed(bytes32) view returns (bool)",
  "function filingKey(uint32, uint16) pure returns (bytes32)",
  "function maxPerBuy() view returns (uint256)",
  "function maxPerDay() view returns (uint256)",
  "function maxBasisBps() view returns (uint16)",
  "function spentOn(uint256) view returns (uint256)",
  "function attestor() view returns (address)",
  "function keeper() view returns (address)",
  "event Bought(uint32 indexed docId, uint16 row, address indexed token, uint256 usdcSpent, uint256 tokensOut, uint256 navAnswer, bytes32 pdfSha256)",
  "event Funded(address indexed from, uint256 amount, bytes32 indexed source)",
  "error AlreadyBought()", "error ApprovalExpired()", "error BadSignature()", "error OverCap()", "error OverDayCap()",
  "error NoMarket()", "error BadFeed()", "error NoFill()", "error PriceAboveNav()", "error NotKeeper()",
]);

export const erc20Abi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function balanceOfUI(address) view returns (uint256)",
  "function approve(address, uint256) returns (bool)",
  "function transfer(address, uint256) returns (bool)",
]);

// EIP-712 shape the attestor signs; must match Coattails.FILING_TYPEHASH.
export const filingTypes = {
  Filing: [
    { name: "docId", type: "uint32" },
    { name: "row", type: "uint16" },
    { name: "token", type: "address" },
    { name: "maxUsdc", type: "uint96" },
    { name: "deadline", type: "uint40" },
    { name: "pdfSha256", type: "bytes32" },
  ],
};
