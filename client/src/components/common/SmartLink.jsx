import { Link } from 'react-router-dom';

/**
 * A link whose target comes from the settings: a page of this website
 * ("/contact") uses the router; a full https:// link opens in a new tab.
 */
export default function SmartLink({ to, children, ...props }) {
  if (to.startsWith('/')) {
    return (
      <Link to={to} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={to} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
