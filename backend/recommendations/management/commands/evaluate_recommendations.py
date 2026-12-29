from django.core.management.base import BaseCommand, CommandError

from recommendations.evaluation import evaluate, load_data


class Command(BaseCommand):
    help = (
        "Hides some follows and likes, and measures how many of them each way of "
        "recommending finds. Only reads the database."
    )

    def add_arguments(self, parser):
        parser.add_argument("--target", choices=["users", "posts", "both"], default="both")
        parser.add_argument(
            "--split",
            choices=["random", "time"],
            default="random",
            help="Hide a random share of each user's follows or likes, or the latest ones",
        )
        parser.add_argument("-k", type=int, default=10, help="How many recommendations count")
        parser.add_argument("--share", type=float, default=0.2, help="How much to hide (0 to 1)")
        parser.add_argument("--repeats", type=int, default=3, help="Random splits to average")
        parser.add_argument("--seed", type=int, default=1)

    def handle(self, *args, **options):
        if options["k"] < 1 or options["repeats"] < 1 or not 0 < options["share"] < 1:
            raise CommandError("-k and --repeats must be at least 1, and --share between 0 and 1.")

        data = load_data()
        target = options["target"]
        for name in ["users", "posts"] if target == "both" else [target]:
            try:
                results, tested = evaluate(
                    data,
                    name,
                    **{key: options[key] for key in ("split", "k", "share", "repeats", "seed")},
                )
            except ValueError as error:
                raise CommandError(str(error)) from error
            self.show(name, results, tested, options)

    def show(self, name, results, tested, options):
        k = options["k"]
        self.stdout.write(f"\nRecommending {name}: {tested} users tested, {options['split']} split")
        if not tested:
            self.stdout.write("Nothing to test: too few follows or likes.")
            return
        header = "".join(f"{label:>17}" for label in (f"precision@{k}", f"recall@{k}", "hit rate"))
        self.stdout.write(f"{'':30}{header}")
        for method, summary in results.items():
            cells = "".join(f"{mean:>10.1%} ±{margin:>5.1%}" for mean, margin in summary)
            self.stdout.write(f"{method:30}{cells}")
