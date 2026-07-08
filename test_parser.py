import re

# Word-to-number dictionary
WORD_TO_NUM = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
    'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
    'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14,
    'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18,
    'nineteen': 19, 'twenty': 20, 'a': 1, 'an': 1
}

UKRAINE_LOCATIONS = {
    'Kyiv': (50.4501, 30.5234),
    'Odesa': (46.4825, 30.7233),
    'Kharkiv': (49.9935, 36.2304),
    'Dnipro': (48.4647, 35.0462),
    'Dnipropetrovsk': (48.4647, 35.0462),
    'Zaporizhzhia': (47.8388, 35.1396),
    'Lviv': (49.8397, 24.0297),
    'Kherson': (46.6354, 32.6169),
    'Mykolaiv': (46.9750, 31.9946),
    'Sumy': (50.9077, 34.7981),
    'Chernihiv': (51.4982, 31.2893),
    'Poltava': (49.5883, 34.5514),
    'Donetsk': (48.0159, 37.8028),
    'Luhansk': (48.5740, 39.3078),
    'Vinnytsia': (49.2331, 28.4682),
    'Zhytomyr': (50.2547, 28.6587),
    'Kirovohrad': (48.5079, 32.2623),
    'Kropyvnytskyi': (48.5079, 32.2623),
    'Khmelnytskyi': (49.4230, 26.9871),
    'Ternopil': (49.5535, 25.5948),
    'Rivne': (50.6199, 26.2516),
    'Volyn': (50.7472, 25.3254),
    'Lutsk': (50.7472, 25.3254),
    'Zakarpattia': (48.6208, 22.2879),
    'Uzhhorod': (48.6208, 22.2879),
    'Ivano-Frankivsk': (48.9215, 24.7097),
    'Cherkasy': (49.4444, 32.0598),
    'Chernivtsi': (48.2917, 25.9352),
    'Kramatorsk': (48.7209, 37.5556),
    'Pokrovsk': (48.2827, 37.1812),
    'Sloviansk': (48.8524, 37.6084),
    'Chuhuiv': (49.8356, 36.6863),
    'Kupiansk': (49.7114, 37.6169),
    'Nikopol': (47.5675, 34.3983),
    'Kryvyi Rih': (47.9105, 33.3918),
    'Marganets': (47.6625, 34.6297),
    'Ochakiv': (46.6186, 31.5478),
}

def parse_number(text):
    text = text.lower().strip()
    if text.isdigit():
        return int(text)
    return WORD_TO_NUM.get(text, 0)

def extract_casualties(title, desc=""):
    combined = (title + " " + desc).lower()
    
    killed = 0
    injured = 0
    
    # Common patterns for killed/deceased
    # E.g. "two people killed", "3 killed", "one person dies", "one dead", "2 deaths", "kills two"
    killed_patterns = [
        r'(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|person|civilian|civilians|child|children|woman|women|man|men)?\s*(?:killed|dead|died|deaths|fatalities)',
        r'(?:kills|killed)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten)',
        r'death toll rises to\s*(\d+)'
    ]
    
    # Common patterns for injured/wounded
    # E.g. "one person injured", "4 wounded", "injures three", "10 casualties"
    injured_patterns = [
        r'(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|person|civilian|civilians|child|children|woman|women|man|men)?\s*(?:injured|wounded|hospitalised|hospitalized)',
        r'(?:injures|injured|wounds|wounded)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten)'
    ]
    
    # Search killed
    for pattern in killed_patterns:
        match = re.search(pattern, combined)
        if match:
            num = parse_number(match.group(1))
            if num > 0:
                killed = max(killed, num)
                
    # Search injured
    for pattern in injured_patterns:
        match = re.search(pattern, combined)
        if match:
            num = parse_number(match.group(1))
            if num > 0:
                injured = max(injured, num)
                
    return killed, injured

def extract_location(title, desc=""):
    combined = title + " " + desc
    
    found_locs = []
    for loc, coords in UKRAINE_LOCATIONS.items():
        # Match word boundaries for the location name
        if re.search(r'\b' + re.escape(loc) + r'\b', combined, re.IGNORECASE):
            found_locs.append((loc, coords))
            
    if found_locs:
        # Prefer more specific locations (e.g. cities over oblasts)
        # For simplicity, return the first one found or we can return all.
        # Let's return the first one.
        return found_locs[0][0], found_locs[0][1]
    return None, None

def test():
    headlines = [
        ("Two people killed in Russian attack on Odesa", "Russian forces struck Odesa on July 8..."),
        ("One person injured in Russian strike on petrol station in Kharkiv", ""),
        ("Four people injured in Russian attacks on Dnipropetrovsk Oblast – photos", ""),
        ("Russian shelling of Kupiansk kills one, injures another", ""),
        ("Russian forces attack Nikopol: 3 injured", ""),
        ("Explosions heard in Kyiv: air defence active", "")
    ]
    
    for title, desc in headlines:
        k, i = extract_casualties(title, desc)
        loc, coords = extract_location(title, desc)
        print(f"Title: {title}")
        print(f"  Location: {loc} ({coords})")
        print(f"  Killed: {k}, Injured: {i}")
        print("-" * 40)

if __name__ == '__main__':
    test()
