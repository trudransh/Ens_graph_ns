import re
from django.db import models
from django.core.exceptions import ValidationError


def validate_ens_name(value: str) -> None:
    if not re.match(r"^[a-z0-9\-\.]+\.eth$", value):
        raise ValidationError(f"{value} is not a valid ENS name")


class FriendRelationship(models.Model):
    ens_name_1 = models.CharField(max_length=255, db_index=True, validators=[validate_ens_name])
    ens_name_2 = models.CharField(max_length=255, db_index=True, validators=[validate_ens_name])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["ens_name_1", "ens_name_2"],
                name="unique_friend_pair",
            ),
        ]
        ordering = ["-created_at"]

    def clean(self) -> None:
        if self.ens_name_1 == self.ens_name_2:
            raise ValidationError("Cannot create a self-referencing edge")
        # Always store the pair in sorted order to prevent duplicates
        if self.ens_name_1 > self.ens_name_2:
            self.ens_name_1, self.ens_name_2 = self.ens_name_2, self.ens_name_1

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.ens_name_1} <-> {self.ens_name_2}"
