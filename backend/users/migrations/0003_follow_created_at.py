from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    """Records when each follow happened.

    The table exists already: Django made it for User.following. So the model is only added to
    Django's own records, and the one change to the database is the new column.
    """

    dependencies = [
        ('users', '0002_user_avatar'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.CreateModel(
                    name='Follow',
                    fields=[
                        ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                        ('from_user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='+', to=settings.AUTH_USER_MODEL)),
                        ('to_user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='+', to=settings.AUTH_USER_MODEL)),
                    ],
                    options={
                        'db_table': 'users_user_following',
                        'unique_together': {('from_user', 'to_user')},
                    },
                ),
                migrations.AlterField(
                    model_name='user',
                    name='following',
                    field=models.ManyToManyField(blank=True, related_name='followers', through='users.Follow', to=settings.AUTH_USER_MODEL),
                ),
            ],
        ),
        # In two steps: adding the column with auto_now_add at once would give every
        # existing row the time of the migration, instead of leaving it empty
        migrations.AddField(
            model_name='follow',
            name='created_at',
            field=models.DateTimeField(null=True),
        ),
        migrations.AlterField(
            model_name='follow',
            name='created_at',
            field=models.DateTimeField(auto_now_add=True, null=True),
        ),
    ]
