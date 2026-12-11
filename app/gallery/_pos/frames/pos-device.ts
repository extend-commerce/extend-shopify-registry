import { type LookMode, POS_LOOK_TOKENS, resolveLookTokens } from "../look/pos-look-tokens";
import type { PosDevice } from "../apis/stand-in-settings";

export const POS_DEVICES: readonly PosDevice[] = ["ipad", "iphone"];
export const DEFAULT_POS_DEVICE: PosDevice = "ipad";

export const POS_DEVICE_LABELS: Readonly<Record<PosDevice, string>> = { ipad: "iPad", iphone: "iPhone" };

export function parsePosDevice(value: string | undefined): PosDevice {
  return POS_DEVICES.find((device) => device === value) ?? DEFAULT_POS_DEVICE;
}

export function readNumberToken(name: keyof typeof POS_LOOK_TOKENS): number {
  const { value } = POS_LOOK_TOKENS[name];
  if (typeof value !== "number") throw new Error(`The token ${name} is not a number.`);
  return value;
}

/** The logical size of a device screen in points, from the tokens file. */
export function readDeviceSize(device: PosDevice): { width: number; height: number } {
  return device === "ipad"
    ? { width: readNumberToken("device.ipad-width"), height: readNumberToken("device.ipad-height") }
    : { width: readNumberToken("device.iphone-width"), height: readNumberToken("device.iphone-height") };
}

export function readColourToken(name: keyof typeof POS_LOOK_TOKENS, mode: LookMode = "light"): string {
  const token = resolveLookTokens(mode)[name];
  if (typeof token?.value !== "string") throw new Error(`The token ${name} is not a colour.`);
  return token.value;
}
