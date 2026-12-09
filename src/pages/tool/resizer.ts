export const prerender = false;
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ url, redirect }) => {
  return redirect(`/tool/cropper${url.search}`, 301);
};
