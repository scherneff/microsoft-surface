# carousel-scroll

Custom **carousel** block. Purpose: scroll-story.

## Authoring (Document Authoring)

Model: `standalone`

One row per slide: a media cell (a video link, or two for desktop + mobile, and/or a picture) and a
content cell (a heading for the title, then the copy).

## Supported variations

- (default): the scroll story — a sticky rounded video card whose slides change as the page scrolls.
- `accordion` (Surface Laptop's newer design): the slides as an accordion list beside one 16:9
  rounded video card. Clicking a title opens it (closing the others) and plays its video; its ×
  closes it, leaving no video showing. The first item starts open. On phones each video sits inside
  its open item, between the title and the copy. Same table as the default; name the block
  `carousel-scroll (accordion)`.

## Universal Editor fields

N/A (Document Authoring project)
