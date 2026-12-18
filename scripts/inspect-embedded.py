import json
import re
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser

class MediaParser(HTMLParser):

    def __init__(self):
        super().__init__()
        self.elements = Counter()
        self.sources = []

    def handle_starttag(self, tag, attrs):

        attributes = dict(attrs)

        if tag in [
            "img", "svg", "canvas", "video",
            "audio", "source", "iframe", "image"
        ]:
            self.elements[tag] += 1

        for key in [
            "src", "srcset", "poster",
            "href", "xlink:href"
        ]:

            value = attributes.get(key)

            if value and (
                tag in ["img", "video", "audio",
                        "source", "iframe", "image"]
            ):
                self.sources.append({
                    "tag": tag,
                    "attribute": key,
                    "value": value[:500]
                })

report = {}

for file in Path("reference/html").glob("*.html"):

    text = file.read_text(errors="ignore")

    parser = MediaParser()
    parser.feed(text)

    report[file.stem] = {

        "html_size_kb": round(
            len(text) / 1024, 2
        ),

        "elements": dict(parser.elements),

        "data_uri_count": len(
            re.findall(r"data:[a-zA-Z]+/", text)
        ),

        "blob_uri_count": text.count("blob:"),

        "css_background_count": len(
            re.findall(
                r"background(?:-image)?\s*:",
                text,
                re.I
            )
        ),

        "srcset_count": text.count("srcset="),

        "media_sources": parser.sources
    }

Path("reports/embedded-media.json").write_text(
    json.dumps(report, indent=2)
)

for name, result in report.items():

    print("\n===== " + name.upper() + " =====")

    for key, value in result.items():
        if key != "media_sources":
            print(key, ":", value)

print("\nSaved: reports/embedded-media.json")
