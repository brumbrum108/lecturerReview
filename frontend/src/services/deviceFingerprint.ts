import FingerprintJS from '@fingerprintjs/fingerprintjs';

const fingerprintPromise = FingerprintJS.load();

export async function getDeviceVisitorId() {
  const agent = await fingerprintPromise;
  const result = await agent.get();
  return result.visitorId;
}
