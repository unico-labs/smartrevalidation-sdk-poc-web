import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import SilentAuth from './pages/SilentAuth';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<SilentAuth />} />
      </Route>
    </Routes>
  );
}

export default App;
