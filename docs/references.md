# references

## direct inspiration

- **bylines**, melanie hoff and kira simon-kennedy (2017). https://github.com/melaniehoff/bylines
  chrome extension that counted the gender of article authors on the new york times, by sending first names to gender-api.com (under 90% confidence = "unsure"). authors only, nyt only. no licence on the repo, so no code is reused here, only the idea.
  how speaking parts differs: it looks at who speaks inside the article, not who wrote it, and it genders people from the article's own words first, names second.

- **the bechdel test**, alison bechdel, "the rule", dykes to watch out for (1985). credited by bechdel to liz wallace.

## visual references

- @rybinfx: machine systems meeting the interface of text. crawler animations, boxes drawn round words.
- (todo: the artist who makes poetry from words on webpages / slideshows by highlighting them. name to find.)

## context

- global media monitoring project (gmmp). runs every five years since 1995. in the 2020 edition women were about a quarter of the people heard, read about or seen in the news. useful as a sanity check: if our numbers come out wildly different, look at the method before celebrating.

## tech

- chrome built-in ai, prompt api: https://developer.chrome.com/docs/ai/prompt-api
  available to extensions from chrome 138. needs ~22gb free disk, and either a gpu with more than 4gb vram or 16gb ram + 4 cpu cores. model downloads once.
- chrome declarativeContent: lets the toolbar icon light up on article pages without reading the page.
- chrome optional permissions: lets "scan every article automatically" ask for access only when someone turns it on.
