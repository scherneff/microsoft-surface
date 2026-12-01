# breadcrumb

Custom **custom** block. Purpose: breadcrumb navigation.

## Authoring (Document Authoring)

Model: `standalone`

Add an empty `breadcrumb` block; any content in it is ignored. The trail is generated:

1. "Do more with Surface" → `/en-us/surface/do-more-with-surface`
2. From page metadata `articlecategory` (`set-up`, `choose-the-best`, `productive`, `secure`, `play`) → `/en-us/surface/do-more-with-surface/{category}`. Omitted if missing/unknown.
3. Page title (`og:title` / `<title>`) → current path (current page).

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)
