from django.db import models as db_models
from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import FriendRelationship
from .serializers import FriendRelationshipSerializer


class FriendRelationshipViewSet(viewsets.ModelViewSet):
    queryset = FriendRelationship.objects.all()
    serializer_class = FriendRelationshipSerializer
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = super().get_queryset()
        ens_name = self.request.query_params.get("ens_name")
        if ens_name:
            name = ens_name.lower().strip()
            qs = qs.filter(
                db_models.Q(ens_name_1=name) | db_models.Q(ens_name_2=name)
            )
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)
