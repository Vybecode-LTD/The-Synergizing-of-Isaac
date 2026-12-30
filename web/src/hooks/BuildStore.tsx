import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { decodeBuild, encodeBuild } from "../engine/buildCodec";
import { readChoices, type Pick } from "../engine/choices";
import { gameData } from "../engine/data";
import type { Build } from "../engine/types";
import { readStored, writeStored } from "./storage";

const KEY = "isaac-toys:build:v1";
/** "Which should I take?": kept for this tab only (dev plans/contracts/which-should-i-take.md). */
const CHOICES_KEY = "isaac-toys:choices:v1";

interface BuildStore {
  build: Build;
  setBuild: (next: Build) => void;
  choices: Pick[];
  setChoices: (next: Pick[]) => void;
}

const Context = createContext<BuildStore | null>(null);

/** The build survives moving between pages and a reload; the builder page also mirrors it in the address bar. */
export function BuildProvider({ children }: { children: ReactNode }) {
  const [build, setState] = useState<Build>(() => {
    // Stored as the same query string the address bar uses, so it gets the same validation. Anything but text
    // there is not ours, and URLSearchParams throws on some of it.
    const stored = readStored<unknown>(KEY, "");
    return decodeBuild(new URLSearchParams(typeof stored === "string" ? stored : ""), gameData);
  });
  const setBuild = useCallback((next: Build) => {
    setState(next);
    writeStored(KEY, encodeBuild(next));
  }, []);
  const [choices, setChoiceState] = useState<Pick[]>(() =>
    readChoices(readStored<unknown>(CHOICES_KEY, [], true), gameData),
  );
  const setChoices = useCallback((next: Pick[]) => {
    setChoiceState(next);
    writeStored(CHOICES_KEY, next, true);
  }, []);
  const value = useMemo(() => ({ build, setBuild, choices, setChoices }), [build, setBuild, choices, setChoices]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useBuildStore(): BuildStore {
  const store = useContext(Context);
  if (!store) throw new Error("useBuildStore needs a BuildProvider above it");
  return store;
}
