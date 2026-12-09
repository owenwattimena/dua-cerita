// Hash routing sederhana: aman di GitHub Pages tanpa konfigurasi 404.
export type Route = 'beranda' | 'lokal' | 'main' | 'ringkasan' | 'riwayat' | 'tentang' | 'dua-hp' | 'ruang';

const ROUTES: Route[] = ['beranda', 'lokal', 'main', 'ringkasan', 'riwayat', 'tentang', 'dua-hp', 'ruang'];

function parse(): { route: Route; param?: string } {
  const [name, param] = location.hash.replace(/^#\/?/, '').split('/');
  const route = (ROUTES as string[]).includes(name) ? (name as Route) : 'beranda';
  return { route, param };
}

export const router = $state(parse());

addEventListener('hashchange', () => {
  Object.assign(router, { param: undefined }, parse());
  scrollTo(0, 0);
});

export function go(route: Route, param?: string) {
  location.hash = route === 'beranda' ? '/' : `/${route}${param ? `/${param}` : ''}`;
}
