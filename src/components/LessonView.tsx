import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Card, Chip } from "./ui";

const Engine3D = lazy(() => import("./Engine3D"));

interface Stroke {
  id: string;
  from: number;
  titleKm: string;
  titleEn: string;
  bodyKm: string;
  chip: string;
}

const STROKES: Stroke[] = [
  {
    id: "intake",
    from: 0,
    titleKm: "១. ស្រូប",
    titleEn: "Intake",
    chip: "bg-sky-400",
    bodyKm:
      "ពីស្តុង (Piston) ចុះក្រោម ស៊ុបាបស្រូប (Intake valve) បើក។ ម៉ាស៊ីនស្រូបខ្យល់ និងសាំងចូលក្នុងស៊ីឡាំង (Cylinder)។",
  },
  {
    id: "compression",
    from: 180,
    titleKm: "២. សង្កត់",
    titleEn: "Compression",
    chip: "bg-amber-400",
    bodyKm:
      "ស៊ុបាបទាំងពីរបិទ។ ពីស្តុងឡើងលើ សង្កត់ល្បាយឱ្យតូច និងក្តៅ ដើម្បីឱ្យឆេះបានល្អ។",
  },
  {
    id: "power",
    from: 360,
    titleKm: "៣. ផ្ទុះ (ធ្វើការ)",
    titleEn: "Power",
    chip: "bg-red-400",
    bodyKm:
      "ប៊ូហ្ស៊ី (Spark plug) បញ្ចេញផ្កាភ្លើងដុតល្បាយ។ ការផ្ទុះច្រានពីស្តុងចុះក្រោម ហើយផ្តល់កម្លាំងដល់ម៉ាស៊ីន។ មានតែចង្វាក់នេះទេ ដែលផលិតកម្លាំង។",
  },
  {
    id: "exhaust",
    from: 540,
    titleKm: "៤. បញ្ចេញផ្សែង",
    titleEn: "Exhaust",
    chip: "bg-slate-400",
    bodyKm:
      "ស៊ុបាបបញ្ចេញ (Exhaust valve) បើក។ ពីស្តុងឡើងលើ រុញផ្សែងចេញតាមបំពង់ផ្សែង (Exhaust)។",
  },
];

const strokeAt = (deg: number) => STROKES.reduce((acc, s) => (deg >= s.from ? s : acc), STROKES[0]);

export default function LessonView() {
  const [angle, setAngle] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.25);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (last.current !== null) {
        // 1× = one full 720° cycle in 8 seconds
        const dt = Math.min(now - last.current, 100);
        setAngle((a) => (a + (dt / 8000) * 720 * speed * 4) % 720);
      }
      last.current = now;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  const stroke = strokeAt(angle);

  return (
    <div className="space-y-4">
      <Card
        title="មេរៀន៖ ម៉ាស៊ីនបួនចង្វាក់"
        subtitle="Four-stroke engine lesson · single cylinder · drag to rotate, pinch to zoom"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-600 bg-slate-900">
          <Suspense
            fallback={<div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Loading 3D…</div>}
          >
            <Engine3D step="A" glbUrl={null} angle={angle} />
          </Suspense>
          <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold text-slate-900 ${stroke.chip}`}>
            {stroke.titleEn}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip active={playing} onClick={() => setPlaying((p) => !p)}>
            {playing ? "⏸ Pause" : "▶ Play"}
          </Chip>
          {[0.25, 0.5, 1].map((s) => (
            <Chip key={s} active={speed === s} onClick={() => setSpeed(s)}>
              {s}×
            </Chip>
          ))}
        </div>

        <label className="mt-3 block text-xs text-slate-400">
          Crankshaft angle: {Math.round(angle)}° / 720°
          <input
            type="range"
            min={0}
            max={719}
            step={1}
            value={Math.round(angle)}
            onChange={(e) => {
              setPlaying(false);
              setAngle(Number(e.target.value));
            }}
            className="mt-1 h-8 w-full accent-amber-400"
            aria-label="Crankshaft angle"
          />
        </label>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {STROKES.map((s) => (
            <Chip
              key={s.id}
              active={stroke.id === s.id}
              onClick={() => {
                setPlaying(false);
                setAngle(s.from + 5);
              }}
            >
              <span className="km">{s.titleKm}</span>
              <span className="block text-xs font-normal opacity-80">{s.titleEn}</span>
            </Chip>
          ))}
        </div>
      </Card>

      <Card title={<span className="km">{stroke.titleKm}</span>} subtitle={stroke.titleEn}>
        <p className="km text-lg">{stroke.bodyKm}</p>
      </Card>

      <Card title="ចំណុចសំខាន់ (Key points)">
        <ul className="km list-disc space-y-2 pl-5 text-base">
          <li>ក្នុង ១ វដ្ត (Cycle) ក្រង់ម៉ាស៊ីន (Crankshaft) បង្វិល ២ ជុំ (720°)។</li>
          <li>ក្បាលកាម (Camshaft) បង្វិលតែ ១ ជុំ ពោលគឺពាក់កណ្តាលល្បឿនក្រង់។</li>
          <li>ស៊ុបាបស្រូប (ពណ៌ខៀវ) បើកពេលស្រូប ហើយស៊ុបាបបញ្ចេញ (ពណ៌ក្រហម) បើកពេលបញ្ចេញផ្សែង។</li>
          <li>ម៉ាស៊ីន Wave 125 FI និង Exciter 150 ជាម៉ាស៊ីនបួនចង្វាក់ស៊ីឡាំងតែមួយ ដូចគំរូនេះ។ ប៉ុន្តែមេរៀននេះជាគំរូទូទៅ មិនមែនរូបរាងម៉ាស៊ីនពិតទេ។</li>
        </ul>
        <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">
          Generic teaching model — idealised valve timing, no real dimensions or specs. Not an exact Honda or Yamaha engine.
        </p>
      </Card>
    </div>
  );
}
