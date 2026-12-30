import spriteConfig from "../../sprite-config.json";

/** Which cell of its sheet a sprite shows. */
export function cellOf(sprite: HTMLElement | null): number {
  const [x, y] = ["--sprite-x", "--sprite-y"].map((name) => Number(sprite?.style.getPropertyValue(name) || NaN));
  return x! + y! * spriteConfig.columns;
}
