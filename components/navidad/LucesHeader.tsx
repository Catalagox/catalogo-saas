import { Navidad } from "../public/FondoPlus";

export default function LucesHeader() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", top: "100%", left: 0, right: 0,
      height: 48, pointerEvents: "none", userSelect: "none" }}>
      <Navidad nieve={false} />
    </div>
  );
}
