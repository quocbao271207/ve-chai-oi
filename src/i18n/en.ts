import { EN_COMMON } from "./en/common";
import { EN_DATA } from "./en/data";
import { EN_USER } from "./en/user";
import { EN_USER2 } from "./en/user2";
import { EN_COLLECTOR } from "./en/collector";
import { EN_FEATURES } from "./en/features";
import { EN_ML } from "./en/ml";
import { EN_INTRO } from "./en/intro";
import { EN_SAFETY } from "./en/safety";
import { EN_TOUR } from "./en/tour";
import { EN_FUND } from "./en/fund";

/** Từ điển tiếng Anh, khoá = chuỗi tiếng Việt gốc. Tách file theo khu vực để dễ làm song song. */
export const EN: Record<string, string> = {
  ...EN_COMMON,
  ...EN_DATA,
  ...EN_USER,
  ...EN_USER2,
  ...EN_COLLECTOR,
  ...EN_FEATURES,
  ...EN_ML,
  ...EN_INTRO,
  ...EN_SAFETY,
  ...EN_TOUR,
  ...EN_FUND,
};
