# quote-spotlight

Custom **quote** block. Purpose: testimonial.

## Authoring (Document Authoring)

Model: `standalone`

Single block table, one row per part. Rows are recognised by their content, so authors can reorder or omit them.

| Row | Cell 1 | Cell 2 |
| --- | --- | --- |
| Background | Desktop photo | Mobile photo (optional, shown in portrait viewports) |
| Heading | Heading (h3) | |
| Quote | Quote paragraph(s); the last paragraph is the attribution | Attribution (optional alternative to the last paragraph) |
| Product | Thumbnail image | Product name, price, **bold** Buy link (italic = secondary pill) |
| Card button | A paragraph holding only a link (e.g. "Watch now") | |

- A row with images only is the background; a row with an image and text is a product card (several are allowed).
- A link-only paragraph without an image (in the quote row or a row of its own) is a button inside the quote card: an outlined frosted pill, as on Surface Laptop Ultra's "The spark and the machine".
- In a dark section (style dark or dark-grey, or a dark theme) the heading uses the mono uppercase display face and, from 1024px, the photo fades to black from the left. Light sections keep the sans heading and no fade.
- An authored blockquote is used as-is; everything else in that row becomes the attribution.
- Unformatted product links are still rendered as the primary pill.
- Full bleed: the section loses its padding and width.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)
