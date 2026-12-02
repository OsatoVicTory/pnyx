import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section className="bg-stone">
      <div className="page flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-4 text-[2.5rem] leading-[1.05] tracking-editorial sm:text-[3.5rem]">This page doesn't exist.</h1>
        <p className="mt-4 max-w-md text-[15px] leading-[1.65] text-muted">The link may be mistyped, or it may point to something that was never on QoreChain testnet.</p>
        <Link to="/" className="btn btn-primary mt-8">
          Go to proposals
        </Link>
      </div>
    </section>
  );
}
