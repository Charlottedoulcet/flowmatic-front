import { Outlet, ScrollRestoration } from "react-router-dom";

// Root of every route: a new page opens at the top, "back" returns to the previous position.
export default function Root() {
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  );
}
