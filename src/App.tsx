import { ThemeProvider } from './contexts/ThemeContext';
import GamedayPage from './pages/GamedayPage';

export default function App() {
  return (
    <ThemeProvider>
      <GamedayPage />
    </ThemeProvider>
  );
}
