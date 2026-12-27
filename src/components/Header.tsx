import { Button } from "@/components/ui/button";
import { useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

const navSections = [
  { label: "정치", path: "politics" },
  { label: "경제", path: "economy" },
  { label: "국제", path: "international" },
  { label: "산업", path: "industry" },
  { label: "사회", path: "society" },
  { label: "이슈", path: "issue" },
];

export const Header = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const today = useMemo(() => {
    const date = new Date();
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, []);

  const handleAuthAction = async () => {
    if (user) {
      await signOut();
    } else {
      navigate("/auth");
    }
  };

  return (
    <header className="bg-[#1b120c] text-white">
      <div className="mx-auto w-full px-10 py-16 lg:px-20">
        <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.35em] text-white/70">
          <span className="font-sans">{today}</span>
          <div className="flex items-center gap-2 text-[11px]">
            <Button
              type="button"
              className="flex items-center justify-center rounded-full bg-white text-[#1b120c] px-4 py-1 text-[10px] font-bold leading-none tracking-[0.2em] shadow-md shadow-black/20 hover:bg-white/90"
              onClick={() => navigate("/auth")}
            >
              구독
            </Button>
            <Button
              type="button"
              className="flex items-center justify-center rounded-full border border-white/50 bg-white/15 px-4 py-1 text-[10px] font-bold leading-none tracking-[0.2em] text-white hover:bg-white/25"
              onClick={handleAuthAction}
            >
              로그인
            </Button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-4xl md:text-5xl uppercase tracking-[0.35em] text-white transition-colors hover:text-white/80"
            style={{ fontFamily: '"UnifrakturCook","Cinzel","Libre Baskerville","Playfair Display",serif' }}
          >
            The Melt
          </button>
          <p className="mt-2 text-[11px] uppercase tracking-[0.45em] text-white/60">
            Ignorance is a failure of duty
          </p>
        </div>

        <nav className="mt-12 pb-4">
          <ul className="flex flex-wrap items-center justify-center gap-20 md:gap-[7rem] text-base md:text-lg font-bold uppercase tracking-[1.2em] text-white">
            {navSections.map(({ label, path }) => (
              <li key={path}>
                <button
                  type="button"
                  onClick={() => navigate(`/section/${path}`)}
                  className="pb-2 text-white/80 transition-colors hover:text-white"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-4 space-y-1">
          <div className="h-0.5 w-full bg-white/90" />
          <div className="h-0.5 w-full bg-white/70" />
        </div>
      </div>
    </header>
  );
};
