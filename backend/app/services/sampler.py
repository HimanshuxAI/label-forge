from typing import List
from app.plugins.registry import plugin_registry, Sampler


def get_sampler(name: str) -> Sampler:
    sampler = plugin_registry.get_sampler(name)
    if not sampler:
        sampler = plugin_registry.get_sampler("stride")
    return sampler