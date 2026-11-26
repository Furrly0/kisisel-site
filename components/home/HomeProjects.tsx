"use client";

import { useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { useWand } from "@/components/home/WandStage";
import { Reveal, Wipe } from "@/components/motion/Reveal";
import {
  StepDots,
  StepLayers,
  WaveRing,
  initialStep,
  nextStep,
  stepName,
  type StageStep,
  type StepNames,
  type StepState,
} from "@/components/projects/StepLayers";

export type HomeProject = {
  id: string;
  number: number;
  title: string;
  description: string;
  inProgress: boolean;
  steps: StageStep[];
  href: string;
};

export type HomeProjectLabels = StepNames & {
  itemLabel: string;
  inProgress: string;
  stepsLabel: string;
  stepGo: string;
  stepShown: string;
};

type Props = {
  items: HomeProject[];
  layout: { cell: string; frame: string }[];
  labels: HomeProjectLabels;
};

const pad = (n: number) => String(n).padStart(2, "0");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, value), text);

/**
 * Anasayfa SAHNE 03 › editoryal proje ızgarası. Asa eldeyken karta kısa tık, Projeler sayfasındaki dinamik döngüyle
 * aynı şekilde altın toz büyüsü atıp kartı sıradaki aşamaya geçirir (son → ilk). Asa yokken kart Projeler sayfasına gider.
 * Aşama yuvarlakları her zaman çalışır: asa eldeyse büyüyle, değilse doğrudan dalga geçişiyle.
 */
export function HomeProjects({ items, layout, labels }: Props) {
  const reduce = useReducedMotion() ?? false;
  const wand = useWand();
  const [cards, setCards] = useState<StepState[]>(() => items.map(initialStep));
  const cardsRef = useRef(cards);
  const frames = useRef<(HTMLAnchorElement | null)[]>([]);
  const busy = useRef(new Set<number>());
  const [announce, setAnnounce] = useState("");

  const commit = (index: number, to: number) => {
    const current = cardsRef.current[index];
    if (current.step === to) return;
    cardsRef.current = cardsRef.current.map((card, i) =>
      i === index ? { step: to, prev: current.step, wave: current.wave + 1 } : card,
    );
    setCards(cardsRef.current);
    const project = items[index];
    setAnnounce(fill(labels.stepShown, { title: project.title, step: stepName(project.steps, to) }));
  };

  /** target yoksa döngüsel sonraki aşama; asa eldeyse önce büyü uçar, çarpmada aşama değişir. */
  const select = async (index: number, target?: number) => {
    if (busy.current.has(index)) return;
    const frame = frames.current[index];
    if (wand.active && frame) {
      busy.current.add(index);
      try {
        await wand.castAt(frame);
      } finally {
        busy.current.delete(index);
      }
    }
    commit(index, target ?? nextStep(cardsRef.current[index].step, items[index].steps.length));
  };

  return (
    <>
      <ul className="mt-16 grid gap-16 md:grid-cols-8 md:gap-x-6 xl:mt-24 xl:grid-cols-12 xl:gap-y-24">
        {items.map((project, index) => {
          const slot = layout[index % layout.length];
          const state = cards[index];
          // Proje 2 (Ürün Tanıtımı): 4:3 poster dikey karede kesilmesin; tamamı kadife zeminde, hover zoom'u kenar kırpmasın.
          const contain = project.number === 2;
          return (
            <li key={project.id} className={slot.cell}>
              <article className="group">
                <Link
                  ref={(el) => {
                    frames.current[index] = el;
                  }}
                  href={project.href}
                  onClick={(event) => {
                    if (!wand.active) return;
                    event.preventDefault();
                    void select(index);
                  }}
                  aria-label={project.title}
                  className="block -outline-offset-2"
                >
                  <Wipe className={`relative overflow-hidden border border-seam ${contain ? "bg-velvet" : "bg-wine"} ${slot.frame}`}>
                    <div
                      className={`absolute inset-0 ${contain ? "" : "transition-transform duration-(--dur-scene) ease-credit group-hover:scale-[1.03] motion-reduce:transition-none"}`}
                    >
                      <StepLayers
                        id={project.id}
                        steps={project.steps}
                        state={state}
                        names={labels}
                        reduce={reduce}
                        sizes="(min-width: 80rem) 50vw, 100vw"
                        contain={contain}
                      />
                    </div>
                    {!reduce && state.wave > 0 && <WaveRing key={state.wave} />}
                  </Wipe>
                </Link>

                <StepDots
                  className="mt-2"
                  title={project.title}
                  steps={project.steps}
                  step={state.step}
                  labels={labels}
                  onSelect={(target) => void select(index, target)}
                />

                <Reveal className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                  <p className="type-timecode pt-2 text-cream-muted">
                    {labels.itemLabel} {pad(project.number)} / {pad(items.length)}
                  </p>
                  <div>
                    <h3 className="type-heading transition-colors duration-(--dur-fast) group-hover:text-brass">
                      <Link href={project.href} className="-outline-offset-2">
                        {project.title}
                      </Link>
                    </h3>
                    <p className="mt-2 max-w-[48ch] text-cream-muted">{project.description}</p>
                    {project.inProgress && <p className="type-timecode mt-3 text-brass">{labels.inProgress}</p>}
                  </div>
                </Reveal>
              </article>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </>
  );
}
