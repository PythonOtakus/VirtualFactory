import type { VfIesProfile } from "@/lib/vf/types";

export type IesParseResult =
  | { ok: true; profile: VfIesProfile }
  | { ok: false; error: string };

const NUMBER_PATTERN = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

function finite(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * 解析 IES LM-63 配光文件，提取峰值光强和 50%/10% 半角。
 * 当前只支持 TILT=NONE；倾斜数据（TILT=INCLUDE）会明确拒绝。
 */
export function parseIes(text: string, fileName = "IES"): IesParseResult {
  if (!text.trim()) {
    return { ok: false, error: "文件为空" };
  }
  const lines = text.split(/\r?\n/);
  const tiltIndex = lines.findIndex((line) => /^\s*TILT\s*=/i.test(line));
  if (tiltIndex < 0) {
    return { ok: false, error: "缺少 TILT 行，不是标准 IES LM-63 文件" };
  }
  const tiltLine = lines[tiltIndex];
  if (!/TILT\s*=\s*NONE/i.test(tiltLine)) {
    return { ok: false, error: "暂不支持 TILT=INCLUDE 的倾斜配光数据" };
  }

  const tiltRemainder = tiltLine
    .replace(/^.*?TILT\s*=\s*NONE/i, "")
    .trim();
  const numericText = [tiltRemainder, ...lines.slice(tiltIndex + 1)]
    .filter(Boolean)
    .join(" ");
  const tokens = numericText.match(NUMBER_PATTERN) ?? [];
  if (tokens.length < 13) {
    return { ok: false, error: "IES 数据行不完整" };
  }
  const numbers = tokens.map(Number);
  if (!numbers.every(Number.isFinite)) {
    return { ok: false, error: "IES 包含无法解析的数值" };
  }

  const verticalCount = Math.trunc(numbers[3]);
  const horizontalCount = Math.trunc(numbers[4]);
  if (
    !Number.isInteger(verticalCount) ||
    !Number.isInteger(horizontalCount) ||
    verticalCount < 1 ||
    horizontalCount < 1 ||
    verticalCount > 361 ||
    horizontalCount > 361 ||
    verticalCount * horizontalCount > 100000
  ) {
    return { ok: false, error: "IES 角度数量超出支持范围" };
  }

  const angleOffset = 13;
  const verticalOffset = angleOffset;
  const horizontalOffset = verticalOffset + verticalCount;
  const candelaOffset = horizontalOffset + horizontalCount;
  const expectedValues = verticalCount * horizontalCount;
  if (numbers.length < candelaOffset + expectedValues) {
    return { ok: false, error: "IES 光强数据少于角度数量要求" };
  }

  const multiplier =
    Number.isFinite(numbers[2]) && numbers[2] > 0 ? numbers[2] : 1;
  const verticalAngles = numbers.slice(verticalOffset, horizontalOffset);
  const candelaValues = numbers.slice(
    candelaOffset,
    candelaOffset + expectedValues
  );

  const rows = verticalAngles.map((angle, index) => {
    let max = 0;
    for (let h = 0; h < horizontalCount; h += 1) {
      max = Math.max(max, candelaValues[index * horizontalCount + h]);
    }
    return { angle, value: max * multiplier };
  });
  rows.sort((a, b) => a.angle - b.angle);

  const maxCandela = rows.reduce((max, row) => Math.max(max, row.value), 0);
  if (!(maxCandela > 0)) {
    return { ok: false, error: "IES 峰值光强为 0" };
  }

  let peak = 0;
  for (let index = 1; index < rows.length; index += 1) {
    if (rows[index].value > rows[peak].value) peak = index;
  }
  const halfAngle = (threshold: number) => {
    let left = peak;
    while (left > 0 && rows[left - 1].value >= maxCandela * threshold) {
      left -= 1;
    }
    let right = peak;
    while (
      right < rows.length - 1 &&
      rows[right + 1].value >= maxCandela * threshold
    ) {
      right += 1;
    }
    return Math.max(
      rows[peak].angle - rows[left].angle,
      rows[right].angle - rows[peak].angle
    );
  };

  const beam = Math.min(120, Math.max(3, halfAngle(0.5)));
  const field = Math.max(beam + 5, halfAngle(0.1));
  const lamps = otherFinite(numbers[0], 1);
  const lumensPerLamp = otherFinite(numbers[1], 0);
  const watts = otherFinite(numbers[12], 0);
  const name = fileName.replace(/\.ies$/i, "").trim() || "IES";

  return {
    ok: true,
    profile: {
      name,
      maxCandela: Math.round(maxCandela * 10) / 10,
      beamAngle: Math.round(beam * 10) / 10,
      fieldAngle: Math.round(Math.min(180, field) * 10) / 10,
      lumens:
        lumensPerLamp > 0
          ? Math.round(lamps * lumensPerLamp)
          : undefined,
      watts: watts > 0 ? Math.round(watts * 10) / 10 : undefined,
    },
  };
}

function otherFinite(value: number | undefined, fallback: number): number {
  return finite(value) ? value : fallback;
}
