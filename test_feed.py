import urllib.request
import xml.etree.ElementTree as ET
import re
from datetime import datetime, timezone
import email.utils

def fetch_feed(url):
    print(f"Fetching {url}...")
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            return response.read()
    except Exception as e:
        print(f"Error fetching {url}: {e}")
        return None

def parse_feed(xml_data):
    if not xml_data:
        return []
    
    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print(f"XML parse error: {e}")
        return []
        
    channel = root.find('channel')
    if channel is None:
        return []
    
    items = []
    now = datetime.now(timezone.utc)
    
    for item in channel.findall('item'):
        title = item.find('title')
        title_text = title.text if title is not None else ""
        
        link = item.find('link')
        link_text = link.text if link is not None else ""
        
        pubDate = item.find('pubDate')
        pubDate_text = pubDate.text if pubDate is not None else ""
        
        description = item.find('description')
        desc_text = description.text if description is not None else ""
        
        # Parse pubDate
        dt = None
        if pubDate_text:
            try:
                dt_tuple = email.utils.parsedate_tz(pubDate_text)
                if dt_tuple:
                    dt = email.utils.mktime_tz(dt_tuple)
                    dt = datetime.fromtimestamp(dt, timezone.utc)
            except Exception as e:
                pass
        
        hours_ago = None
        if dt:
            hours_ago = (now - dt).total_seconds() / 3600
        
        items.append({
            'title': title_text,
            'link': link_text,
            'pubDate': pubDate_text,
            'description': desc_text,
            'dt': dt,
            'hours_ago': hours_ago
        })
    return items

def main():
    feeds = [
        "https://www.pravda.com.ua/eng/rss/",
        "https://www.ukrinform.net/rss"
    ]
    
    for url in feeds:
        xml = fetch_feed(url)
        if xml:
            items = parse_feed(xml)
            print(f"Total items in feed: {len(items)}")
            recent_items = [it for it in items if it['hours_ago'] is not None and it['hours_ago'] <= 24]
            print(f"Items in the last 24h: {len(recent_items)}")
            for it in recent_items[:10]:
                print(f"- [{it['hours_ago']:.1f}h ago] {it['title']}")
                print(f"  Link: {it['link']}")

if __name__ == '__main__':
    main()
