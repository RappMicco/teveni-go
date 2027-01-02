import { ButtonLink } from "../../components/ui/Button.jsx";

export const NotFound = () => (
  <div className="container-page py-24 text-center">
    <p className="text-6xl">🍫</p>
    <h1 className="mt-4 text-3xl font-extrabold">Page not found</h1>
    <p className="mt-2 text-neutral-600">The page you're looking for isn't here.</p>
    <ButtonLink to="/" className="mt-6">
      Go home
    </ButtonLink>
  </div>
);
