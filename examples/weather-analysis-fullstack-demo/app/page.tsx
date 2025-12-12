'use client';

import {useChat} from 'ai/react';
import {useEffect, useRef, useState} from 'react';
import {WeatherCanvas} from '@/components/WeatherCanvas';
import styles from './page.module.css';

export default function Home() {
    const {messages, input, handleInputChange, handleSubmit, isLoading} = useChat({
        api: '/api/chat',
    });

    const [visualizationCode, setVisualizationCode] = useState<string>('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Extract visualization code from tool calls
    useEffect(() => {
        // Look through all messages for generateVisualization tool calls
        for (let i = messages.length - 1; i >= 0; i--) {
            const message = messages[i];

            if (message.role === 'assistant' && message.toolInvocations) {
                // Find the most recent generateVisualization tool call
                const vizTool = message.toolInvocations.find(
                    (tool: any) => tool.toolName === 'generateVisualization'
                );

                if (vizTool && vizTool.state === 'result' && vizTool.args?.code) {
                    console.log('Setting visualization code from tool invocation:', vizTool.args.code);
                    setVisualizationCode(vizTool.args.code);
                    return; // Use the most recent one
                }
            }
        }
    }, [messages]);

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1>Chart Convo</h1>
                <p>Interactive Weather Data Analysis</p>
            </header>

            <div className={styles.main}>
                <div className={styles.chatPanel}>
                    <div className={styles.messages}>
                        {messages.length === 0 && (
                            <div className={styles.welcome}>
                                <h2>Welcome to Chart Convo!</h2>
                                <p>Ask me about historical weather data and I'll help you explore and visualize it.</p>
                                <div className={styles.examples}>
                                    <p><strong>Try asking:</strong></p>
                                    <ul>
                                        <li>"Show me the temperature in New York for the last week"</li>
                                        <li>"Compare precipitation in London and Paris last month"</li>
                                        <li>"Visualize daily temperature trends for San Francisco"</li>
                                    </ul>
                                </div>
                            </div>
                        )}

                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={message.role === 'user' ? styles.userMessage : styles.assistantMessage}
                            >
                                <div className={styles.messageHeader}>
                                    {message.role === 'user' ? 'You' : 'Assistant'}
                                </div>
                                <div className={styles.messageContent}>
                                    {message.content}
                                </div>
                            </div>
                        ))}

                        {isLoading && (
                            <div className={styles.assistantMessage}>
                                <div className={styles.messageHeader}>Assistant</div>
                                <div className={styles.messageContent}>
                                    <div className={styles.typing}>Thinking...</div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef}/>
                    </div>

                    <form onSubmit={handleSubmit} className={styles.inputForm}>
                        <input
                            type="text"
                            value={input}
                            onChange={handleInputChange}
                            placeholder="Ask about weather data..."
                            disabled={isLoading}
                            className={styles.input}
                        />
                        <button type="submit" disabled={isLoading} className={styles.sendButton}>
                            Send
                        </button>
                    </form>
                </div>

                <div className={styles.visualizationPanel}>
                    <div className={styles.canvasContainer}>
                        {visualizationCode ? (
                            <WeatherCanvas
                                code={visualizationCode}
                                width={800}
                                height={600}
                            />
                        ) : (
                            <div className={styles.placeholder}>
                                <p>Visualizations will appear here</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
