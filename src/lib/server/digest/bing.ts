import { SourceError } from './source';

/**
 * STUB: Bing is not read yet. With a key set, the digest names it as unavailable. To build:
 * GET https://ssl.bing.com/webmaster/api.svc/json/GetRankAndTrafficStats?siteUrl=…&apikey=…
 * (also GetQueryStats and GetPageStats). These take no dates: choose the rows by their "Date".
 * https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi
 */
export async function readBing(): Promise<never> {
	throw new SourceError('not built yet');
}
