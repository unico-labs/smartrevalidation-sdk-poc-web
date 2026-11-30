import { Outlet } from 'react-router-dom';

const Layout = () => (
  <div className="min-h-screen bg-[#F3F5FA]">
    <header className="bg-[#0B1B33] pb-[18px] pt-6 text-center">
      <img src="/unicologo.png" alt="unico" className="mx-auto h-[31px]" />
      <p className="mt-1.5 text-[13px] text-[#4C8CFF]">SilentAuth · SDK Web POC</p>
    </header>
    <main>
      <Outlet />
    </main>
  </div>
);

export default Layout;
