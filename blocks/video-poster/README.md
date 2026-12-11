# video-poster

Custom **video** block. Purpose: article hero video.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row holding a poster image and a link to the video (in one cell
or two). The video plays inline when the visitor clicks the poster's play button.

Video links can be:

- a video file (`.mp4`, `.webm`, `.mov` or an `.m3u8` stream),
- a Scene7 video (`https://cdn-dynmedia-1.microsoft.com/is/content/…`, as on microsoft.com), or
- a **Dynamic Media** delivery URL, with or without `/play`, e.g.
  `https://delivery-p112310-e1104563.adobeaemcloud.com/adobe/assets/urn:aaid:aem:<id>/play`. It
  streams adaptively where the browser plays HLS natively, otherwise plays the asset's MP4; with no
  poster image, the asset's thumbnail is used.

Put the full video URL as the link text: the block plays from the text when the link's address has
been rewritten (the importer does this).

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)
