import { notFound } from 'next/navigation';
import { Sheet } from './sheet.tsx';

/** Every act as small pictures, for checking by eye. Only exists while developing. */
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Sheet />;
}
