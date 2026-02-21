import { describe, it, beforeEach } from "node:test";
import { strict as assert } from "node:assert";
import hre from "hardhat";
import { getAddress } from "viem";  // ← import this for checksum

const { viem } = await hre.network.connect(); // or hre.viem if already set up

describe("StudentRegistry", () => {
  let registry: Awaited<ReturnType<typeof viem.deployContract>>;
  let admin: Awaited<ReturnType<typeof viem.getWalletClients>>[number];
  let user1: Awaited<ReturnType<typeof viem.getWalletClients>>[number];
  let publicClient: Awaited<ReturnType<typeof viem.getPublicClient>>;

  beforeEach(async () => {
    const walletClients = await viem.getWalletClients();
    admin = walletClients[0];
    user1 = walletClients[1];

    registry = await viem.deployContract("StudentRegistry", []);

    publicClient = await viem.getPublicClient();
  });

  it("should set correct admin in constructor", async () => {
    const contractAdmin = await registry.read.admin();

    // Use viem's getAddress to normalize both to checksummed format
    const normalizedContractAdmin = getAddress(contractAdmin);
    const normalizedExpected   = getAddress(admin.account.address);

    assert.strictEqual(normalizedContractAdmin, normalizedExpected);
  });

  it("should allow admin to register student", async () => {
    await registry.write.registerStudent([
      user1.account.address,
      "Nidhi Sharma",
      22,
      101n,
    ]);

    const info = await registry.read.getStudentInfo([user1.account.address]);

    assert.strictEqual(info[0], "Nidhi Sharma");
    assert.strictEqual(Number(info[1]), 22);
    assert.strictEqual(Number(info[2]), 0); // Status.Applied = 0

    const count = await registry.read.studentCount();
    assert.strictEqual(count, 1n);
  });

  it("should emit StudentAdded event", async () => {
    const txHash = await registry.write.registerStudent([
      user1.account.address,
      "Amit",
      19,
      102n,
    ]);

    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

    // Find log from our contract
    const log = receipt.logs.find(
      (l) => l.address.toLowerCase() === registry.address.toLowerCase()
    );

    assert.ok(log !== undefined, "No log emitted from the contract");

    // Minimal check: at least 1 topic (topic0 = event sig) + data
    assert.ok(log.topics.length >= 1, "No event topics found");

    // Optional but recommended: check topic0 matches StudentAdded signature
    // keccak256("StudentAdded(address,string,uint256,uint8)")
    const expectedTopic0 = "0x7e0503e31322ab8d49473c839f2e1d8e58b7f0910a0a89f3e2448be7f4b721b3";
    assert.strictEqual(
      log.topics[0],
      expectedTopic0,
      "Emitted event is not StudentAdded"
    );

    // If you want full decoding (better), add ABI import:
    // import StudentRegistryArtifact from "../artifacts/contracts/StudentRegistry.sol/StudentRegistry.json";
    // Then:
    // const decoded = publicClient.decodeEventLog({
    //   abi: StudentRegistryArtifact.abi,
    //   data: log.data,
    //   topics: log.topics,
    // });
    // assert.strictEqual(decoded.args.studentAddress, user1.account.address);
  });

  it("should revert when non-admin tries to register", async () => {
    await assert.rejects(
      registry.write.registerStudent(  // ← no .connect – use second wallet directly
        [
          user1.account.address,
          "Hacker",
          25,
          999n,
        ],
        { account: user1.account }      // ← pass as tx option (viem style)
      ),
      (err: any) => {
        const msg = err?.shortMessage || err?.message || "";
        return (
          msg.includes("NotAdmin") ||
          msg.includes("custom error") ||
          msg.includes("reverted") ||
          msg.toLowerCase().includes("execution reverted")
        );
      },
      "Expected custom error 'NotAdmin'"
    );
  });

  it("should calculate scholarship correctly (pure function)", async () => {
    const high = await registry.read.calculateScholarship([95n]);
    assert.strictEqual(high, 10000n * (10n ** 18n));

    const low = await registry.read.calculateScholarship([60n]);
    assert.strictEqual(low, 0n);
  });
});