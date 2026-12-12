import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/states'

export function NotFoundPage() {
  return (
    <EmptyState title="Page not found" hint="This route does not exist in the console." action={<Link to="/" className="text-[12px] font-medium text-accent hover:underline">Back to overview</Link>} />
  )
}
