from abc import ABC, abstractmethod
from typing import Dict, List, Any
from pathlib import Path
import importlib.util
import sys


class Exporter(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""
    output_ext: str = ".zip"

    @abstractmethod
    def export(self, project, annotations: List[Any], out_dir: Path) -> Path:
        pass


class Sampler(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""

    @abstractmethod
    def sample(self, media, config: Dict[str, Any]) -> List[int]:
        pass


class MLBackend(ABC):
    name: str
    version: str = "1.0.0"
    description: str = ""

    @abstractmethod
    def predict(self, frame) -> List[Any]:
        pass

    @abstractmethod
    def train(self, project) -> None:
        pass


class PluginRegistry:
    def __init__(self):
        self._exporters: Dict[str, Exporter] = {}
        self._samplers: Dict[str, Sampler] = {}
        self._ml_backends: Dict[str, MLBackend] = {}

    def register_exporter(self, exporter: Exporter):
        self._exporters[exporter.name] = exporter

    def register_sampler(self, sampler: Sampler):
        self._samplers[sampler.name] = sampler

    def register_ml_backend(self, backend: MLBackend):
        self._ml_backends[backend.name] = backend

    def get_exporter(self, name: str) -> Exporter:
        return self._exporters.get(name)

    def get_sampler(self, name: str) -> Sampler:
        return self._samplers.get(name)

    def get_ml_backend(self, name: str) -> MLBackend:
        return self._ml_backends.get(name)

    def get_exporters(self) -> List[Exporter]:
        return list(self._exporters.values())

    def get_samplers(self) -> List[Sampler]:
        return list(self._samplers.values())

    def get_ml_backends(self) -> List[MLBackend]:
        return list(self._ml_backends.values())

    def load_plugins_from_dir(self, plugin_dir: Path):
        if not plugin_dir.exists():
            return

        for plugin_file in plugin_dir.glob("*.py"):
            if plugin_file.name.startswith("_"):
                continue
            try:
                spec = importlib.util.spec_from_file_location(plugin_file.stem, plugin_file)
                module = importlib.util.module_from_spec(spec)
                sys.modules[plugin_file.stem] = module
                spec.loader.exec_module(module)

                if hasattr(module, "register"):
                    module.register(self)
            except Exception as e:
                print(f"Failed to load plugin {plugin_file}: {e}")


plugin_registry = PluginRegistry()


class StrideSampler(Sampler):
    name = "stride"
    description = "Sample every N frames"

    def sample(self, media, config: Dict[str, Any]) -> List[int]:
        stride = config.get("stride", 5)
        start = config.get("start_frame", 0)
        end = config.get("end_frame") or media.frame_count or 0
        max_frames = config.get("max_frames", 500)

        frames = list(range(start, min(end, media.frame_count or 0), stride))
        return frames[:max_frames]


class RandomSampler(Sampler):
    name = "random"
    description = "Random percentage of frames"

    def sample(self, media, config: Dict[str, Any]) -> List[int]:
        import random
        percentage = config.get("percentage", 10)
        max_frames = config.get("max_frames", 500)
        total = media.frame_count or 0

        n = min(int(total * percentage / 100), max_frames, total)
        frames = random.sample(range(total), n)
        return sorted(frames)


class KeyframeSampler(Sampler):
    name = "keyframe"
    description = "Extract only I-frames (keyframes)"

    def sample(self, media, config: Dict[str, Any]) -> List[int]:
        return StrideSampler().sample(media, config)


plugin_registry.register_sampler(StrideSampler())
plugin_registry.register_sampler(RandomSampler())
plugin_registry.register_sampler(KeyframeSampler())