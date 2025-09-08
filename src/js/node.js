import * as THREE from 'three';

class Node {
    constructor(personData, config = {}) {
        this.data = personData;
        this.mesh = null;
        this.position = new THREE.Vector3();
        this.textureLoader = new THREE.TextureLoader();
        this.config = {
            nodeSize: 0.1,
            glowEffect: false,
            minYear: 1993, //default value;
            maxYear: 2025, //
            zRange: 50,
            zRangeMode: 'fixed',
            ...config
        };
        this.originalScale = this.config.nodeSize;
        this.sprite = null; // <-- Add this line
        this.spriteScale = 5; // Default sprite scale
    }

    updateYearRange(minYear, maxYear, zRange = null) {
        this.config.minYear = minYear;
        this.config.maxYear = maxYear;
        if (zRange !== null) {
            this.config.zRange = zRange;
        }
        
        this.updateZPosition();
    }

    updateZPosition() {
        if (this.mesh && this.data.year) {
            const zPosition = this.calculateZFromYear(this.data.year);
            this.mesh.position.z = zPosition;
            
            if (this.sprite) {
                this.sprite.position.z = zPosition;
            }
        }
    }

    calculateZFromYear(year) {
        const { minYear, maxYear, zRange, zRangeMode } = this.config;
        
        if (minYear === maxYear) return 0;
        
        const effectiveZRange = zRangeMode === 'dynamic' ? 
            (maxYear - minYear) + 1 : 
            zRange;
        
        return ((year - minYear) / (maxYear - minYear)) * effectiveZRange - (effectiveZRange / 2);
    }

    async createNode(allYears = null) {
        console.log(`Creating node for ${this.data.name}, selfie path: ${this.data.selfie}`);
        
        const geometry = new THREE.SphereGeometry(this.originalScale, 32, 32);
        const color = new THREE.Color(this.config.nodeColor);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: false
        });
        this.mesh = new THREE.Mesh(geometry, material);

        // Set initial Z position based on year
        if (this.data.year) {
            const zPosition = this.calculateZFromYear(this.data.year);
            this.mesh.position.z = zPosition;
        }
        
        // Only add glow effect if enabled in config
        if (this.config.glowEffect) {
            const glowGeometry = new THREE.SphereGeometry(this.originalScale * 1.2, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.3,
                side: THREE.BackSide
            });
            
            const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
            this.mesh.add(glowMesh);
        }
        
        // Add user data for interactions
        this.mesh.userData = {
            name: this.data.name,
            joinDate: this.data.joinDate,
            referrals: this.data.referrals || [],
            selfie: this.data.selfie,
            selfiecropped: this.data.selfiecropped,
            year: this.data.year || null,
            category: this.data.category || null,
            nodeInstance: this
        };
        
        // --- Add Sprite for Cropped Image with fallback ---
        if (this.data.selfiecropped && this.data.name) {
            // 1. Use a fallback texture first (solid color or default image)
            const fallbackTexture = new THREE.TextureLoader().load('./assets/selfies/fallback.png'); // or use a solid color canvas
            const spriteMaterial = new THREE.SpriteMaterial({
                map: fallbackTexture,
                depthTest: false,
                trabsparent: true,
            });
            this.sprite = new THREE.Sprite(spriteMaterial);
            this.sprite.renderOrder = 999;

            // NEW: Position sprite slightly above node
            this.sprite.position.y = this.originalScale * 2;
            
            // NEW: Position sprite update w.r.t z
            if (this.data.year) {
                this.sprite.position.z = this.calculateZFromYear(this.data.year);
            }
            
            // Start hidden if not in cropped mode
            const initialScale = (this.useCroppedImage ? this.spriteScale : 0);
            this.sprite.scale.set(this.originalScale * initialScale, this.originalScale * initialScale, 1);
            this.sprite.center.set(0.5, 0.5);
            this.sprite.visible = this.useCroppedImage;
            this.mesh.add(this.sprite);
            
            // Add user data to sprite for interactions
            this.sprite.userData = {
                name: this.data.name,
                joinDate: this.data.joinDate,
                referrals: this.data.referrals || [],
                selfie: this.data.selfie,
                selfiecropped: this.data.selfiecropped,
                nodeInstance: this
            };

            // 2. Load the real image in the background
            this.loadTexturePromise(this.data.selfiecropped)
                .then(texture => {
                    // 3. Swap in the real texture when loaded
                    this.sprite.material.map = texture;
                    this.sprite.material.needsUpdate = true;
                })
                .catch(() => {
                    // Optionally handle error (keep fallback)
                });
        }
        
        return this.mesh;
    }

    loadTexturePromise(path) {
        return new Promise((resolve, reject) => {
            this.textureLoader.load(
                path,
                (texture) => resolve(texture),
                undefined,
                (error) => reject(error)
            );
        });
    }

    update(newData) {
        this.data = newData;
        if (this.mesh) {
            this.mesh.userData = {
                name: this.data.name,
                joinDate: this.data.joinDate,
                referrals: this.data.referrals || [],
                selfie: this.data.selfie,
                selfiecropped: this.data.selfiecropped,
                year: this.data.year || null,
                category: this.data.category || null,
                nodeInstance: this
            };  
        }
    }

    // MODIFIED: Set pos with z w.r.t. year
    setPosition(x, y) {
        this.position.set(x, y, this.mesh ? this.mesh.position.z : 0);
        if (this.mesh) {
            this.mesh.position.x = x;
            this.mesh.position.y = y;
        }
    }

    setSpriteScale(scale) {
        this.spriteScale = scale;
        if (this.sprite) {
            this.sprite.scale.set(this.originalScale * scale, this.originalScale * scale, 1);
        }
    }

    // NEW: visibility
    setVisibility(isVisible, opacity = 1) {
        if (this.mesh) {
            this.mesh.visible = isVisible;
            this.mesh.material.opacity = opacity;
            this.mesh.material.transparent = opacity < 1;
            
            if (this.sprite) {
                this.sprite.visible = isVisible && this.useCroppedImage;
                this.sprite.material.opacity = opacity;
                this.sprite.material.transparent = opacity < 1;
            }
        }
    }
}

export { Node };
