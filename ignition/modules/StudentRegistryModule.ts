import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("StudentRegistryModule", (m) => {
  // Deploy the contract (no constructor args needed)
  const registry = m.contract("StudentRegistry");

  // Optional: you can call functions right after deployment
  // m.call(registry, "someInitFunction", []);

  return { registry };
});