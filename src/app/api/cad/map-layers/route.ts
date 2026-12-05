import { NextResponse } from "next/server";
import { CAD_LAYER_ROLES } from "@/engine/cad/roles";

type Body = {
  layers: Array<{
    name: string;
    segmentCount: number;
    insertCount?: number;
  }>;
};

/**
 * OpenAI 兼容 Chat Completions → 图层角色映射。
 * env: CAD_LLM_API_KEY, CAD_LLM_BASE_URL（可选）, CAD_LLM_MODEL（可选）
 */
export async function POST(req: Request) {
  const key = process.env.CAD_LLM_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "未配置 CAD_LLM_API_KEY，请用规则/预设映射" },
      { status: 503 }
    );
  }
  const base = (
    process.env.CAD_LLM_BASE_URL || "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const model = process.env.CAD_LLM_MODEL || "gpt-4o-mini";

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "无效 JSON" }, { status: 400 });
  }
  if (!body?.layers?.length) {
    return NextResponse.json({ error: "缺少 layers" }, { status: 400 });
  }

  const layerList = body.layers
    .slice(0, 80)
    .map(
      (l) =>
        `- ${l.name} (lines=${l.segmentCount}, inserts=${l.insertCount ?? 0})`
    )
    .join("\n");

  const system = `你是洁净室 CAD 图层分类器。只能把每层映射到这些角色之一：${CAD_LAYER_ROLES.join(", ")}。
输出严格 JSON 数组，元素字段：layer, role, confidence(0-1), evidence, catalogHint(可选, 仅 duct-main|duct-branch|duct-return|door|window|equipment-placeholder), system(可选 supply|return|fresh)。
不要发明其它 role 或 catalogHint。不确定用 ignore 或 underlay。`;

  const user = `请为下列图层生成映射：\n${layerList}`;

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          {
            role: "user",
            content: `${user}\n\n请用 {"mappings":[...]} 包装数组。`,
          },
        ],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      return NextResponse.json(
        { error: `LLM 请求失败：${res.status} ${t.slice(0, 200)}` },
        { status: 502 }
      );
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content ?? "{}";
    let parsed: { mappings?: unknown[] };
    try {
      parsed = JSON.parse(content) as { mappings?: unknown[] };
    } catch {
      return NextResponse.json({ error: "LLM 返回非 JSON" }, { status: 502 });
    }
    const mappings = Array.isArray(parsed.mappings)
      ? parsed.mappings
      : Array.isArray(parsed)
        ? parsed
        : [];
    return NextResponse.json({ mappings });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "LLM 调用失败" },
      { status: 502 }
    );
  }
}

export async function GET() {
  const configured = Boolean(
    process.env.CAD_LLM_API_KEY || process.env.OPENAI_API_KEY
  );
  return NextResponse.json({ configured });
}
