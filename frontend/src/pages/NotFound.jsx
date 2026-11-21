import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[50vh] max-w-md place-items-center px-4 text-center">
      <div className="space-y-4"><p className="font-display text-7xl font-extrabold text-tomato">404</p><h1 className="text-2xl font-bold">We could not find that page</h1><p className="text-muted">It may have moved, or the product may no longer be available.</p><Link to="/"><Button>Back to home</Button></Link></div>
    </div>
  );
}
