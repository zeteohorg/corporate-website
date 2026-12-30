import type { GuideLink } from './guide';
import type { Door } from '../enquiry/fields';

/** Text, or ids of facts.json for product statements and figures. */
export type GuideCell = string | { facts: string[] };

export type GuideTable = {
	caption: string;
	headers: string[];
	/** One cell per header; the first cell names the row. */
	rows: Array<[string, ...GuideCell[]]>;
};

export type GuideSection = {
	/** Anchor of the section, unique on the page */
	id: string;
	/** The reader's question */
	heading: string;
	paragraphs: string[];
	list?: { items: string[]; ordered?: boolean };
	table?: GuideTable;
};

/** Everything a guide page shows, apart from the labels in `copy.ts`. */
export type GuideContent = {
	/** Id of the page in pages.json */
	pageId: string;
	meta: { title: string; description: string };
	/** The reader's question */
	title: string;
	/** Direct answer in two sentences, shown first */
	answer: string;
	sections: GuideSection[];
	/** ISO date of the last review, such as 2026-01-31 */
	reviewedOn: string;
	/** Ids of pages in pages.json */
	related: string[];
	/** Blog posts to list after them: pages.json holds no posts */
	posts?: GuideLink[];
	/** Door sent with the enquiry form; 'site' when missing */
	door?: Door;
};
