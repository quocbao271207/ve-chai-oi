import type { MaterialId } from "./materials";

/** Minh hoạ phẳng 64×64 cho từng loại phế liệu (dùng chung cho icon React và ảnh mẫu SVG). */
export const ART: Record<MaterialId, string> = {
  pet: `
    <path d="M27 5h10v7H27z" fill="#1E63B5"/>
    <path d="M28 12h8l1 5c6 3 9 7 9 13v24c0 3-2 5-5 5H23c-3 0-5-2-5-5V30c0-6 3-10 9-13z" fill="#A9D8F7" stroke="#2F8FD8" stroke-width="2" stroke-linejoin="round"/>
    <rect x="18.5" y="34" width="27" height="10" fill="#2F8FD8"/>
    <path d="M23.5 25v25" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  can: `
    <rect x="18" y="12" width="28" height="44" rx="5" fill="#E04E39"/>
    <ellipse cx="32" cy="55" rx="14" ry="3.5" fill="#B5362A"/>
    <rect x="18" y="28" width="28" height="9" fill="#FFF6EE"/>
    <ellipse cx="32" cy="13" rx="14" ry="4" fill="#D5DBE1" stroke="#9AA3AD" stroke-width="1.5"/>
    <ellipse cx="34" cy="12.5" rx="4" ry="1.6" fill="#9AA3AD"/>
    <path d="M22.5 19v33" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`,
  glass: `
    <rect x="28" y="3" width="8" height="6" rx="1.5" fill="#174D33"/>
    <path d="M28 9h8v12c6 3 9 7 9 12v22c0 3-2 5-5 5H24c-3 0-5-2-5-5V33c0-5 3-9 9-12z" fill="#43B17E" stroke="#1F7A50" stroke-width="2" stroke-linejoin="round"/>
    <rect x="19.5" y="38" width="25" height="11" fill="#F6E7C6"/>
    <path d="M24 27v22" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`,
  carton: `
    <path d="M7 24 32 35v25L7 49z" fill="#D9A86E"/>
    <path d="M57 24 32 35v25l25-11z" fill="#BC8649"/>
    <path d="M7 24 32 13l25 11-25 11z" fill="#E8C192"/>
    <path d="M19 18.5 44 29.5" stroke="#F7E7C6" stroke-width="4.5"/>
    <path d="M7 24 32 13l25 11v25L32 60 7 49zM7 24l25 11 25-11M32 35v25" fill="none" stroke="#8A5F2C" stroke-width="2" stroke-linejoin="round"/>`,
  paper: `
    <rect x="9" y="42" width="46" height="11" rx="2" fill="#EDE7DA" stroke="#7A6F5A" stroke-width="1.6"/>
    <rect x="12" y="31" width="43" height="11" rx="2" fill="#F6F2E9" stroke="#7A6F5A" stroke-width="1.6"/>
    <rect x="8" y="20" width="45" height="11" rx="2" fill="#FBF8F1" stroke="#7A6F5A" stroke-width="1.6"/>
    <path d="M13 25h18M13 28h12M16 36h22M15 47h26" stroke="#B5AC98" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M40 18v37" stroke="#B5651D" stroke-width="2.2"/>`,
  hdpe: `
    <rect x="22" y="6" width="11" height="7" rx="1.5" fill="#5B3FBF"/>
    <path d="M21 13h13l4 6h5c4 0 6 3 6 7v26c0 4-3 6-6 6H21c-4 0-6-2-6-6V24c0-7 2-11 6-11z" fill="#F7F4FD" stroke="#7B5CD6" stroke-width="2" stroke-linejoin="round"/>
    <rect x="38" y="24" width="6" height="10" rx="3" fill="#7B5CD6" opacity=".35"/>
    <rect x="18" y="38" width="20" height="10" rx="2" fill="#7B5CD6"/>
    <path d="M20 22v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  metal: `
    <path d="M10 28v17c0 6 9 10 20 10s20-4 20-10V28" fill="#8D99A6" stroke="#5B6B7A" stroke-width="2"/>
    <ellipse cx="30" cy="28" rx="20" ry="6.5" fill="#B9C2CB" stroke="#5B6B7A" stroke-width="2"/>
    <ellipse cx="30" cy="28" rx="14" ry="3.6" fill="#6F7D8B"/>
    <path d="M50 31h9" stroke="#5B6B7A" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M16 36v9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`,
  ewaste: `
    <rect x="19" y="5" width="26" height="54" rx="6" fill="#363B43"/>
    <rect x="23" y="11" width="18" height="17" rx="2" fill="#9BE3D8"/>
    <path d="M26 15h8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    ${[0, 1, 2, 3]
      .map((r) =>
        [0, 1, 2]
          .map((c) => `<circle cx="${26 + c * 6}" cy="${34 + r * 6}" r="1.9" fill="#F2B544"/>`)
          .join(""),
      )
      .join("")}`,
  tetra: `
    <path d="M19 20 L32 8 L45 20 Z" fill="#CFEAF2" stroke="#1F8FB0" stroke-width="2" stroke-linejoin="round"/>
    <rect x="19" y="20" width="26" height="38" rx="2" fill="#FFFFFF" stroke="#1F8FB0" stroke-width="2"/>
    <rect x="19" y="34" width="26" height="14" fill="#1F8FB0"/>
    <path d="M24 41c3-3 6 3 9 0s6 3 8 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M38 14 L41 3" stroke="#F5B82E" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M23 24v8" stroke="#1F8FB0" stroke-width="2" stroke-linecap="round" opacity=".35"/>`,
  battery: `
    <rect x="27" y="6" width="10" height="6" rx="1.5" fill="#9AA3AD"/>
    <rect x="20" y="11" width="24" height="48" rx="5" fill="#2E2A33"/>
    <rect x="20" y="11" width="24" height="18" rx="5" fill="#8B3FA8"/>
    <rect x="20" y="24" width="24" height="5" fill="#8B3FA8"/>
    <path d="M32 15v8M28 19h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M28 42l4-7v5h4l-4 7v-5z" fill="#F5B82E"/>
    <path d="M24 33v20" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".3"/>`,
};

export const artSvg = (id: MaterialId) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${ART[id]}</svg>`;
