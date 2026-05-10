document.addEventListener("DOMContentLoaded", () => {
    // UI Elements
    const introScreen = document.getElementById('intro-screen');
    const customizationScreen = document.getElementById('customization-screen');
    const cardContainer = document.getElementById('card-container');
    const bgMusic = document.getElementById('bg-music');
    const editBtn = document.getElementById('edit-btn');
    const actionButtons = document.getElementById('action-buttons');
    const shareBtn = document.getElementById('share-btn');
    
    // Form Elements
    const inputIntro = document.getElementById('input-intro');
    const inputTitle = document.getElementById('input-title');
    const inputMessage = document.getElementById('input-message');
    const inputSignoff = document.getElementById('input-signoff');
    const inputImage = document.getElementById('input-image');
    const saveConfigBtn = document.getElementById('save-config-btn');
    const fileLabel = document.querySelector('.file-label');
    const removeImageBtn = document.getElementById('remove-image-btn');

    // Display Elements
    const displayIntro = document.getElementById('display-intro');
    const displayTitle = document.getElementById('display-title');
    const messageContainer = document.getElementById('message-container');
    const displaySignoff = document.getElementById('display-signoff');
    const displayImage = document.getElementById('display-image');
    const openBtn = document.getElementById('open-btn');
    const card = document.getElementById('card');
    const cardGlow = document.getElementById('card-glow');

    let customImageDataURL = null;
    let defaultImageDataURL = typeof defaultBouquet !== 'undefined' ? defaultBouquet : null; 
    let finalMessage = ""; // To be typed
    let typingTimeout;

    // 1. Setup Petals
    setupPetals();

    // 2. Check for saved configuration
    loadConfiguration();

    // 3. Handle File Input Change (Update Label)
    inputImage.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            fileLabel.textContent = e.target.files[0].name;
            removeImageBtn.style.display = 'block';
            const reader = new FileReader();
            reader.onload = (event) => {
                customImageDataURL = event.target.result;
            };
            reader.readAsDataURL(e.target.files[0]);
        } else {
            resetImageInput();
        }
    });

    // Remove Image Event
    removeImageBtn.addEventListener('click', () => {
        resetImageInput();
    });

    function resetImageInput() {
        fileLabel.textContent = "Choose an Image...";
        customImageDataURL = null;
        inputImage.value = '';
        removeImageBtn.style.display = 'none';
    }

    // 4. Save Configuration
    saveConfigBtn.addEventListener('click', () => {
        const config = {
            intro: inputIntro.value || "For You, Mom",
            title: inputTitle.value || "Happy Mother's Day",
            message: inputMessage.value || "To the world, you are a mother, but to our family, you are the world. Thank you for your endless love, your unwavering support, and all the beautiful moments we share.",
            signoff: inputSignoff.value || "With all my love,",
            image: customImageDataURL // Can be null, in which case we use default
        };

        // Save to localStorage
        try {
            localStorage.setItem('mothersDayConfig', JSON.stringify(config));
        } catch (e) {
            console.error("Could not save to localStorage (image might be too large).", e);
        }

        applyConfiguration(config);
        
        // Switch screens
        customizationScreen.style.display = 'none';
        introScreen.style.display = 'flex';
        introScreen.style.opacity = '1';
        introScreen.style.visibility = 'visible';
        editBtn.style.display = 'block';
        actionButtons.style.opacity = '0';
        actionButtons.style.pointerEvents = 'none';
        
        // Reset card state if it was previously open
        cardContainer.style.display = 'none';
        cardContainer.style.opacity = '0';
        messageContainer.innerHTML = '';
        messageContainer.classList.remove('typing-done');
        displaySignoff.style.opacity = '0';
        clearTimeout(typingTimeout);
    });

    // 5. Open Card Event
    openBtn.addEventListener('click', () => {
        introScreen.style.opacity = '0';
        
        setTimeout(() => {
            introScreen.style.visibility = 'hidden';
            introScreen.style.display = 'none';
            
            cardContainer.style.display = 'block';
            setTimeout(() => {
                cardContainer.style.opacity = '1';
                setTimeout(startTyping, 500);
            }, 50);

            bgMusic.volume = 0.5;
            bgMusic.play().catch(e => console.log("Audio play prevented."));
            
        }, 1000);
    });

    // Share Button Event
    shareBtn.addEventListener('click', async () => {
        const originalText = shareBtn.innerHTML;
        shareBtn.innerHTML = 'Generating...';
        shareBtn.disabled = true;

        // Reset transforms for accurate capture
        card.style.transform = 'none';
        card.style.transition = 'none';

        // Swap image src to a base64 data URL so html2canvas can render it
        const originalSrc = displayImage.src;
        const captureDataURL = customImageDataURL || defaultImageDataURL;
        if (captureDataURL) displayImage.src = captureDataURL;

        try {
            const canvas = await html2canvas(card, {
                backgroundColor: '#fff8f8',
                scale: 2,
                useCORS: true,
                allowTaint: false
            });

            // Restore original src
            displayImage.src = originalSrc;

            canvas.toBlob(async (blob) => {
                const file = new File([blob], "Mothers_Day_Card.png", { type: "image/png" });
                
                // Try Web Share API first
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: 'Happy Mother\'s Day',
                            text: 'Look at this beautiful card I made for you!',
                            files: [file]
                        });
                    } catch (error) {
                        console.log('Sharing failed or was cancelled.', error);
                        if (error.name !== 'AbortError') {
                            downloadFile(file);
                        }
                    }
                } else {
                    // Fallback: Download the file
                    downloadFile(file);
                }
                
                resetShareBtn(originalText);
            }, 'image/png');
        } catch (error) {
            displayImage.src = originalSrc; // Restore on error too
            console.error("Error generating image", error);
            alert("Sorry, there was an error generating the card image.");
            resetShareBtn(originalText);
        }
    });

    function resetShareBtn(originalText) {
        shareBtn.innerHTML = originalText;
        shareBtn.disabled = false;
        card.style.transition = 'transform 0.5s ease-out';
    }

    function downloadFile(file) {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 6. Edit Button Event
    editBtn.addEventListener('click', () => {
        // Stop audio and typing
        bgMusic.pause();
        bgMusic.currentTime = 0;
        clearTimeout(typingTimeout);

        cardContainer.style.display = 'none';
        introScreen.style.display = 'none';
        editBtn.style.display = 'none';
        customizationScreen.style.display = 'flex';
    });

    // 7. Parallax and Glow Effect
    function handleMouseMove(e) {
        if (window.innerWidth <= 768) return; 
        
        const bounds = card.getBoundingClientRect();
        const mouseX = e.clientX;
        const mouseY = e.clientY;
        
        const leftX = mouseX - bounds.x;
        const topY = mouseY - bounds.y;
        const center = {
            x: leftX - bounds.width / 2,
            y: topY - bounds.height / 2
        }

        const rotateX = center.y * -0.05; 
        const rotateY = center.x * 0.05;  

        card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        
        cardGlow.style.left = `${leftX}px`;
        cardGlow.style.top = `${topY}px`;
    }

    function handleMouseLeave() {
        if (window.innerWidth <= 768) return;
        card.style.transform = `rotateX(0deg) rotateY(0deg)`;
        card.style.transition = 'transform 0.5s ease-out';
    }

    function handleMouseEnter() {
        if (window.innerWidth <= 768) return;
        card.style.transition = 'transform 0.1s ease-out';
    }

    document.addEventListener('mousemove', handleMouseMove);
    card.addEventListener('mouseleave', handleMouseLeave);
    card.addEventListener('mouseenter', handleMouseEnter);

    // Helpers

    function loadConfiguration() {
        const saved = localStorage.getItem('mothersDayConfig');
        if (saved) {
            const config = JSON.parse(saved);
            
            // Populate form fields
            inputIntro.value = config.intro;
            inputTitle.value = config.title;
            inputMessage.value = config.message;
            inputSignoff.value = config.signoff;
            if (config.image) {
                customImageDataURL = config.image;
                fileLabel.textContent = "Custom Image Loaded";
                removeImageBtn.style.display = 'block';
            } else {
                resetImageInput();
            }

            applyConfiguration(config);
            
            // Show intro screen, hide customization
            customizationScreen.style.display = 'none';
            introScreen.style.display = 'flex';
            editBtn.style.display = 'block';
        } else {
            // First time visitor
            customizationScreen.style.display = 'flex';
            introScreen.style.display = 'none';
        }
    }

    function applyConfiguration(config) {
        displayIntro.textContent = config.intro;
        displayTitle.textContent = config.title;
        finalMessage = config.message;
        displaySignoff.textContent = config.signoff;
        
        if (config.image) {
            displayImage.src = config.image;
        } else {
            // Use base64 default bouquet if available to prevent canvas tainting
            displayImage.src = defaultImageDataURL || "floral_bouquet.png";
        }
    }

    let i = 0;
    const typingSpeed = 30; 

    function startTyping() {
        messageContainer.innerHTML = ''; // Reset
        i = 0;
        
        function typeChar() {
            if (i < finalMessage.length) {
                // Handle newlines gracefully for textarea input
                if (finalMessage.charAt(i) === '\n') {
                    messageContainer.innerHTML += '<br>';
                } else {
                    messageContainer.innerHTML += finalMessage.charAt(i);
                }
                i++;
                typingTimeout = setTimeout(typeChar, typingSpeed);
            } else {
                messageContainer.classList.add('typing-done');
                setTimeout(() => {
                    displaySignoff.style.opacity = '1';
                    actionButtons.style.opacity = '1';
                    actionButtons.style.pointerEvents = 'auto';
                }, 500);
            }
        }
        typeChar();
    }
});

// SVG Petal Generator
function setupPetals() {
    const petalsContainer = document.getElementById('petals-container');
    const petalCount = 40; 
    
    const petalSVG = `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M50,0 C80,30 100,60 50,100 C0,60 20,30 50,0 Z" />
        </svg>
    `;

    for (let i = 0; i < petalCount; i++) {
        createPetal(petalsContainer, petalSVG);
    }
}

function createPetal(container, svgContent) {
    const petalWrapper = document.createElement('div');
    petalWrapper.classList.add('petal-svg');
    petalWrapper.innerHTML = svgContent;

    const size = Math.random() * 20 + 10; 
    const leftPosition = Math.random() * 100; 
    const animationDuration = Math.random() * 15 + 10; 
    const animationDelay = Math.random() * 10; 

    petalWrapper.style.width = `${size}px`;
    petalWrapper.style.height = `${size}px`;
    petalWrapper.style.left = `${leftPosition}vw`;
    petalWrapper.style.top = `-50px`;

    petalWrapper.animate([
        { transform: `translate3d(0, 0, 0) rotate(0deg)`, opacity: 0 },
        { opacity: Math.random() * 0.5 + 0.3, offset: 0.1 },
        { transform: `translate3d(${Math.random() * 100 - 50}px, 110vh, 0) rotate(${Math.random() * 720}deg)`, opacity: 0 }
    ], {
        duration: animationDuration * 1000,
        delay: animationDelay * 1000,
        iterations: Infinity,
        easing: 'linear'
    });

    container.appendChild(petalWrapper);
}
