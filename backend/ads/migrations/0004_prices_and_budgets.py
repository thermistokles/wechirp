from decimal import Decimal

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('ads', '0003_ad_likes_and_views'),
    ]

    operations = [
        migrations.CreateModel(
            name='Price',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('company_type', models.CharField(choices=[('science', 'Science'), ('nature', 'Nature'), ('entertainment', 'Entertainment'), ('technology', 'Technology'), ('garden', 'Flowers and garden'), ('travel', 'Travel'), ('food', 'Food'), ('sport', 'Sport'), ('finance', 'Finance'), ('fashion', 'Fashion'), ('cars', 'Cars'), ('other', 'Something else')], max_length=20, unique=True)),
                ('price', models.DecimalField(decimal_places=2, max_digits=5)),
                ('share', models.FloatField(null=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
        ),
        # Ads from before there were prices get the average price and a budget of $10
        migrations.AddField(
            model_name='ad',
            name='budget',
            field=models.DecimalField(decimal_places=2, default=Decimal('10.00'), max_digits=7),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='ad',
            name='price',
            field=models.DecimalField(decimal_places=2, default=Decimal('5.00'), max_digits=5),
            preserve_default=False,
        ),
        migrations.AlterField(
            model_name='ad',
            name='status',
            field=models.CharField(choices=[('in_review', 'In review'), ('running', 'Running'), ('paused', 'Paused'), ('rejected', 'Rejected'), ('ended', 'Ended')], default='in_review', max_length=20),
        ),
    ]
