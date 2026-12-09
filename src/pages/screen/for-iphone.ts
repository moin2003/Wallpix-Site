export const prerender = false;
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ redirect }) => {
  return redirect('/screen/phone-wallpapers', 301);
};
