from rest_framework import serializers
from .models import FriendRelationship


class FriendRelationshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = FriendRelationship
        fields = ["id", "ens_name_1", "ens_name_2", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate(self, data):
        name1 = data.get("ens_name_1", "").lower().strip()
        name2 = data.get("ens_name_2", "").lower().strip()

        if not name1 or not name2:
            raise serializers.ValidationError("Both ENS names are required")

        if name1 == name2:
            raise serializers.ValidationError("Cannot create a self-referencing edge")

        # Normalize: always store sorted
        if name1 > name2:
            name1, name2 = name2, name1

        data["ens_name_1"] = name1
        data["ens_name_2"] = name2

        if FriendRelationship.objects.filter(ens_name_1=name1, ens_name_2=name2).exists():
            raise serializers.ValidationError("This relationship already exists")

        return data
