import { useRouterState } from '@tanstack/react-router';
import { localeFromPath } from './i18n';

/** Localized skip link for page layouts that do not provide their own. */
export function SkipLink() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  return (
    <a href='#main-content' className='skip-link'>
      {localeFromPath(pathname) === 'ja' ? '本文へスキップ' : 'Skip to content'}
    </a>
  );
}
