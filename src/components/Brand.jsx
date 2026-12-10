export default function Brand({ children }) {
  return (
    <header className="brand">
      <img src="/swapnear.png" alt="SwapNearBohol logo" />
      <h1>
        SwapNear<span>Bohol</span>
      </h1>
      {children && <p>{children}</p>}
    </header>
  );
}
