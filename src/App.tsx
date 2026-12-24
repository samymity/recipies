import { BookOpen, CalendarDays, Settings, ShoppingBasket, Sun } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { today, weekStart } from './dates';
import { isPreview, useBack } from './device';
import { InstallBanner } from './InstallBanner';
import { DayScreen } from './screens/DayScreen';
import { RecipeEditor } from './screens/RecipeEditor';
import { RecipeScreen } from './screens/RecipeScreen';
import { RecipesScreen } from './screens/RecipesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ShoppingScreen } from './screens/ShoppingScreen';
import { WeekScreen } from './screens/WeekScreen';
import { Toast } from './ui';

const TABS = [
  { id: 'day', label: 'Today', Icon: Sun },
  { id: 'week', label: 'Week', Icon: CalendarDays },
  { id: 'recipes', label: 'Recipes', Icon: BookOpen },
  { id: 'shopping', label: 'Shopping', Icon: ShoppingBasket },
  { id: 'settings', label: 'Settings', Icon: Settings },
] as const;

// Nothing in Settings works on the try-out page.
const SHOWN_TABS = TABS.filter(({ id }) => id !== 'settings' || !isPreview);

type Tab = (typeof TABS)[number]['id'];

export type Page = { type: 'recipe'; id: string; servings?: number } | { type: 'edit'; id: string | null };

function BackToFirstTab({ go }: { go: () => void }) {
  useBack(go);
  return null;
}

export function App() {
  const [now, setNow] = useState(today);
  const [tab, setTab] = useState<Tab>('day');
  const [day, setDay] = useState(now);
  const [week, setWeek] = useState(() => weekStart(now));
  const [pages, setPages] = useState<Page[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number>(undefined);

  // The app can stay open overnight, so check the date each time it comes back to the front.
  useEffect(() => {
    const check = () => {
      const t = today();
      if (document.visibilityState !== 'visible' || t === now) return;
      setNow(t);
      setDay(t);
      setWeek(weekStart(t));
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [now]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const listScroll = useRef(0);
  const open = (page: Page) => {
    if (!pages.length) listScroll.current = window.scrollY;
    setPages((p) => [...p, page]);
  };
  const back = () => setPages((p) => p.slice(0, -1));
  const page = pages.at(-1);

  // Coming back from a recipe returns to the same place in the list.
  useLayoutEffect(() => {
    window.scrollTo(0, page ? 0 : listScroll.current);
    if (!page) listScroll.current = 0;
  }, [tab, page]);

  return (
    <Toast value={showToast}>
      {page?.type === 'recipe' && (
        <RecipeScreen key={page.id} id={page.id} servings={page.servings} now={now} onBack={back} onEdit={() => open({ type: 'edit', id: page.id })} />
      )}
      {page?.type === 'edit' && (
        <RecipeEditor id={page.id} onBack={back} onSaved={(id) => (page.id ? back() : setPages((p) => [...p.slice(0, -1), { type: 'recipe', id }]))} />
      )}
      {!page && (
        <>
          {tab !== 'day' && <BackToFirstTab go={() => setTab('day')} />}
          {tab === 'day' && <DayScreen day={day} now={now} setDay={setDay} open={open} />}
          {tab === 'week' && (
            <WeekScreen
              week={week}
              now={now}
              setWeek={setWeek}
              openDay={(d) => {
                setDay(d);
                setTab('day');
              }}
              goShopping={() => setTab('shopping')}
            />
          )}
          {tab === 'recipes' && <RecipesScreen open={open} />}
          {tab === 'shopping' && <ShoppingScreen week={week} now={now} setWeek={setWeek} goWeek={() => setTab('week')} />}
          {tab === 'settings' && <SettingsScreen />}
          {tab === 'day' && <InstallBanner showHow={() => setTab('settings')} />}
          <nav className="tabs">
            {SHOWN_TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => {
                  if (id === 'day') setDay(now);
                  setTab(id);
                }}
              >
                <Icon size={24} />
                {label}
              </button>
            ))}
          </nav>
        </>
      )}
      <div className="toast" role="status">
        {toast && <span>{toast}</span>}
      </div>
    </Toast>
  );
}
