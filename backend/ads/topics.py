"""What users post about, for the ad prices (see prices.py). A post is about a topic when it has
one of its words, or a hashtag with that word. It can be about several topics, or none."""

import html
import re
from collections import Counter

from django.utils.html import strip_tags

from .models import Company

Type = Company.Type

# Words with several common meanings ("show", "series", "invest", "driving") are left
# out: a missed post matters less than one under the wrong topic.
WORDS = {
    Type.SCIENCE: """
        science sciences scientific scientist scientists research researcher researchers
        hypothesis experiment experiments laboratory phd postdoc professor academic academia
        physics physicist chemistry chemist biology biologist geology geologist geoscience
        astronomy astronomer astrophysics cosmology paleontology palaeontology archaeology
        neuroscience genetics genome dna protein proteins evolution evolutionary microbiology
        microscopy microscope immunology virology epidemiology anatomy ecology climate volcano
        fossil fossils dinosaur dinosaurs mineral minerals telescope nasa galaxy galaxies planet
        planets asteroid comet spacecraft quantum molecule molecules bacteria virus viruses
        psychology mathematics statistics preprint peerreview stem womeninstem sciart scicomm
        histsci philsci academicsky fossilfriday mecfs edusky evobio paleobio
    """,
    Type.NATURE: """
        nature wildlife bird birds birding birdwatching owl owls penguin penguins animal animals
        mammal mammals insect insects invertebrate invertebrates butterfly butterflies moth moths
        beetle beetles bee bees spider spiders whale whales dolphin shark sharks fish octopus
        marine ocean oceans coral forest forests woodland tree trees fungi fungus mushroom
        mushrooms lichen moss conservation biodiversity habitat primates marinelife birdglamour
        penguinpicoftheday invertefest
    """,
    Type.ENTERTAINMENT: """
        music song songs album albums concert band guitar piano vinyl playlist spotify movie
        movies film films cinema netflix tv television episode novel novels book books bookstore
        podcast podcasts videogame videogames gaming nintendo playstation xbox boardgame comic
        comics anime theatre theater comedy festival
    """,
    Type.TECHNOLOGY: """
        technology software hardware programming programmer code coding developer developers
        python javascript typescript java rust react django linux windows android iphone ios app
        apps api database server servers computer computers laptop keyboard ai ml llm llms chatgpt
        robot robots robotics cybersecurity opensource github docker startup algorithm algorithms
    """,
    Type.GARDEN: """
        garden gardens gardening gardener flower flowers florist bouquet rose roses tulip tulips
        orchid orchids daffodil daffodils sunflower sunflowers seedling seedlings compost
        greenhouse houseplant houseplants allotment succulents tomatoes
    """,
    Type.TRAVEL: """
        travel traveling travelling traveler trip trips airport hotel hotels hostel
        beach beaches vacation holidays tourist tourism passport itinerary sightseeing roadtrip
        backpacking luggage
    """,
    Type.FOOD: """
        food foods recipe recipes cook cooking cooked bake baked baking bread sourdough cake
        cookies pizza pasta soup cheese chocolate coffee espresso tea breakfast lunch dinner
        restaurant restaurants cafe vegan vegetarian delicious foodie
    """,
    Type.SPORT: """
        sport sports football soccer basketball baseball tennis cricket rugby hockey golf marathon
        gym workout workouts yoga cycling cyclist olympics olympic athlete athletes hiking
        climbing skiing fitness league worldcup
    """,
    Type.FINANCE: """
        finance financial money investing investment investor investors stocks savings
        mortgage inflation economy economics bank banks banking crypto bitcoin tax taxes pension
        salary budget
    """,
    Type.FASHION: """
        fashion outfit outfits dress dresses clothes clothing shoes sneakers jacket jeans jewelry
        jewellery handbag makeup skincare streetwear ootd
    """,
    Type.CARS: """
        car cars automotive tesla bmw toyota ferrari porsche motorcycle
        motorcycles ev evs suv formula1 f1
    """,
}
# {word: its topics}
TOPICS_BY_WORD = {}
for topic, words in WORDS.items():
    for word in words.split():
        TOPICS_BY_WORD.setdefault(word, set()).add(topic)


def get_topics(content):
    """The topics of a post's HTML."""
    # A space, so that "<p>one</p><p>two</p>" doesn't become "onetwo"
    text = html.unescape(strip_tags(content.replace("<", " <"))).lower()
    # Without web addresses: "example.com/science" says little
    text = re.sub(r"https?://\S+", " ", text)
    words = set(re.findall(r"\w+", text))
    return set().union(*(TOPICS_BY_WORD.get(word, ()) for word in words))


def count_topics(contents):
    """{topic: how many of the posts are about it}."""
    return Counter(topic for content in contents for topic in get_topics(content))
