import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const MATERIALS = ["pet", "can", "glass", "carton", "paper", "hdpe", "metal", "ewaste", "tetra", "battery"] as const;
const HAZARDS = ["broken_glass", "sharp", "needle", "gas", "swollen_battery", "chemical"] as const;

export const hasCredentials = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

const PROMPT = `Bạn là hệ thống nhận diện phế liệu tái chế (ve chai) cho một ứng dụng ở Việt Nam.
Nhìn ảnh và liệt kê các vật có thể bán cho người thu gom ve chai, gom theo nhóm.

Các loại (trường "material"):
- pet: chai nhựa trong (nước suối, nước ngọt)
- can: lon nhôm (bia, nước ngọt)
- glass: chai/lọ thuỷ tinh
- carton: thùng/hộp carton, bìa cứng
- paper: giấy báo, sách vở, giấy vụn (đếm theo xấp ~1kg)
- hdpe: nhựa cứng đục (can dầu, chai sữa, chai dầu gội, xô nhựa)
- metal: sắt thép, nồi chảo, kim loại vụn (không phải lon nhôm)
- ewaste: đồ điện tử nhỏ (điện thoại, sạc, quạt nhỏ, bàn phím…)
- tetra: hộp giấy đựng sữa/nước uống (Tetra Pak, hộp sữa tươi, hộp nước trái cây)
- battery: pin rời (pin tiểu AA/AAA, pin cúc áo, pin sạc) — rác nguy hại, vẫn liệt kê để app hướng dẫn xử lý

Quy tắc:
- Mỗi phần tử trong "items" là một cụm vật cùng loại nằm gần nhau; nếu cùng loại nhưng ở hai chỗ khác nhau thì tách thành hai phần tử.
- "count" là số vật đếm được (ước lượng hợp lý nếu bị che khuất một phần, không phóng đại).
- "box" là khung bao của cụm: [x_min, y_min, x_max, y_max], số nguyên trong thang 0–1000 theo chiều rộng/chiều cao ảnh.
- "confidence" từ 0 đến 1.
- Bỏ qua rác hữu cơ, túi nilon bẩn, đồ không bán được.
- Không thấy phế liệu nào thì trả "items": [].
- "summary": một câu tiếng Việt ngắn, thân thiện, mô tả những gì bạn thấy.

An toàn cho người thu gom (trường "hazards"): liệt kê các mối nguy NHÌN THẤY RÕ trong ảnh, để người thu gom chuẩn bị găng tay/dụng cụ trước khi tới:
- broken_glass: mảnh thuỷ tinh/kính vỡ, chai vỡ
- sharp: kim loại sắc cạnh, nắp lon bung, dao kéo, đinh, tôn rách
- needle: kim tiêm, ống tiêm, vật dụng y tế
- gas: bình gas mini, bình xịt (aerosol), bình chữa cháy
- swollen_battery: pin phồng, sạc dự phòng/pin điện thoại hư, phồng
- chemical: can/chai hoá chất, sơn, thuốc trừ sâu, dầu nhớt
Chỉ liệt kê khi thấy rõ; không đoán. Không thấy thì trả "hazards": [].`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "items", "hazards"],
  properties: {
    summary: { type: "string" },
    hazards: { type: "array", items: { type: "string", enum: [...HAZARDS] } },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["material", "count", "box", "confidence"],
        properties: {
          material: { type: "string", enum: [...MATERIALS] },
          count: { type: "integer" },
          box: { type: "array", items: { type: "integer" } },
          confidence: { type: "number" },
        },
      },
    },
  },
} as const;

const Result = z.object({
  summary: z.string(),
  hazards: z.array(z.enum(HAZARDS)).default([]),
  items: z.array(
    z.object({
      material: z.enum(MATERIALS),
      count: z.number().int(),
      box: z.array(z.number()),
      confidence: z.number(),
    }),
  ),
});

export async function detectRecyclables(dataUrl: string, lang: "vi" | "en" = "vi") {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(dataUrl);
  if (!m) throw new Error("unsupported image");
  const media_type = m[1] as "image/jpeg" | "image/png" | "image/webp" | "image/gif";

  const response = await getClient().beta.messages.create({
    model: process.env.DETECT_MODEL ?? "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: {
      effort: (process.env.DETECT_EFFORT as "low" | "medium" | "high") ?? "low",
      format: { type: "json_schema", schema: SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type, data: m[2] } },
          {
            type: "text",
            text: PROMPT + (lang === "en" ? '\n\nWrite the "summary" field in English.' : ""),
          },
        ],
      },
    ],
  } as Anthropic.Beta.Messages.MessageCreateParamsNonStreaming);

  if (response.stop_reason === "refusal") throw new Error("refused");
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("no text block");
  const parsed = Result.parse(JSON.parse(text.text));

  const detections = parsed.items
    .filter((it) => it.count > 0)
    .map((it) => {
      const b = it.box.length === 4 ? it.box.map((v) => Math.min(1000, Math.max(0, v)) / 1000) : null;
      return {
        material: it.material,
        count: Math.min(it.count, 500),
        box: b && b[2] > b[0] && b[3] > b[1] ? ([b[0], b[1], b[2] - b[0], b[3] - b[1]] as const) : null,
        confidence: it.confidence,
      };
    });
  return { summary: parsed.summary, detections, hazards: [...new Set(parsed.hazards)] };
}
